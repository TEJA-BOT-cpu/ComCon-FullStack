package com.comcon.service;

import com.comcon.dto.PlacementAnalyticsResponse;
import com.comcon.dto.PlacementAnalyticsResponse.CompanyStats;
import com.comcon.dto.PlacementAnalyticsResponse.SkillStats;
import com.comcon.dto.PlacementAnalyticsResponse.Summary;
import com.comcon.dto.PlacementAnalyticsResponse.YearStats;
import com.comcon.exception.BadRequestException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PlacementAnalyticsService {
    private static final String AGGREGATES = """
        COUNT(DISTINCT c.id) AS company_count,
        COUNT(DISTINCT d.id) AS drive_count,
        COUNT(r.id) AS role_count,
        COUNT(p.id) AS reported_outcome_roles,
        SUM(p.applied_count) AS applied_count,
        SUM(p.shortlisted_count) AS shortlisted_count,
        SUM(p.selected_count) AS selected_count,
        COUNT(r.annual_ctc_inr) AS reported_ctc_roles,
        MIN(r.annual_ctc_inr) AS minimum_ctc,
        AVG(r.annual_ctc_inr) AS average_ctc,
        MAX(r.annual_ctc_inr) AS maximum_ctc
        """;
    // Only join one-to-one outcome records to roles: skill/branch/round lists
    // must never multiply salary samples or placement counts.
    private static final String FROM = """
        FROM placement_drives d
        JOIN companies c ON c.id = d.company_id
        LEFT JOIN placement_job_roles r ON r.drive_id = d.id
        LEFT JOIN placement_records p ON p.role_id = r.id
        """;
    private final NamedParameterJdbcTemplate jdbc;

    public PlacementAnalyticsService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public PlacementAnalyticsResponse getAnalytics(Integer year) {
        if (year != null && (year < 1990 || year > 2100)) {
            throw new BadRequestException("Placement year must be between 1990 and 2100.");
        }

        String where = year == null ? "" : " WHERE d.placement_year = :year\n";
        MapSqlParameterSource params = new MapSqlParameterSource();
        if (year != null) params.addValue("year", year);

        Summary summary = jdbc.queryForObject("SELECT " + AGGREGATES + FROM + where, params,
            (rs, rowNum) -> mapSummary(rs));

        // Keep all years available for comparison even when a single year is selected.
        List<YearStats> yearlyTrends = jdbc.query("SELECT d.placement_year, " + AGGREGATES + FROM
            + " GROUP BY d.placement_year ORDER BY d.placement_year", new MapSqlParameterSource(),
            (rs, rowNum) -> new YearStats(rs.getInt("placement_year"), mapSummary(rs)));

        List<CompanyStats> companies = jdbc.query("SELECT c.id AS company_id, c.name AS company_name, c.industry, "
            + AGGREGATES + FROM + where + """
               GROUP BY c.id, c.name, c.industry
               ORDER BY CASE WHEN COUNT(p.id) = 0 THEN 1 ELSE 0 END,
                 SUM(p.selected_count) DESC, COUNT(r.id) DESC, LOWER(c.name), c.id
               LIMIT 10
               """, params, (rs, rowNum) -> new CompanyStats(rs.getLong("company_id"),
                rs.getString("company_name"), rs.getString("industry"), mapSummary(rs)));

        List<SkillStats> topSkills = jdbc.query("""
            SELECT MIN(TRIM(s.skill)) AS skill, COUNT(DISTINCT r.id) AS role_count
            FROM placement_drives d
            JOIN placement_job_roles r ON r.drive_id = d.id
            JOIN placement_role_skills s ON s.role_id = r.id
            """ + where + """
            GROUP BY LOWER(TRIM(s.skill))
            ORDER BY COUNT(DISTINCT r.id) DESC, LOWER(TRIM(s.skill))
            LIMIT 10
            """, params, (rs, rowNum) -> new SkillStats(rs.getString("skill"), rs.getLong("role_count")));

        return new PlacementAnalyticsResponse(year, summary, yearlyTrends, companies, topSkills);
    }

    private static Summary mapSummary(ResultSet rs) throws SQLException {
        Long applied = rs.getObject("applied_count", Long.class);
        Long shortlisted = rs.getObject("shortlisted_count", Long.class);
        Long selected = rs.getObject("selected_count", Long.class);
        BigDecimal rate = applied != null && applied > 0 && selected != null
            ? BigDecimal.valueOf(selected).multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(applied), 2, RoundingMode.HALF_UP)
            : null;
        BigDecimal average = rs.getBigDecimal("average_ctc");
        return new Summary(
            rs.getLong("company_count"), rs.getLong("drive_count"), rs.getLong("role_count"),
            rs.getLong("reported_outcome_roles"), applied, shortlisted, selected, rate,
            rs.getLong("reported_ctc_roles"), rs.getBigDecimal("minimum_ctc"),
            average == null ? null : average.setScale(2, RoundingMode.HALF_UP), rs.getBigDecimal("maximum_ctc")
        );
    }
}
