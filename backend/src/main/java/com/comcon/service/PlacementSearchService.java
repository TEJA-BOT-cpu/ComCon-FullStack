package com.comcon.service;

import com.comcon.dto.PlacementSearchRequest;
import com.comcon.dto.PlacementSearchResponse;
import com.comcon.dto.PlacementSearchResponse.RoleMatch;
import com.comcon.entity.EmploymentType;
import com.comcon.exception.BadRequestException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PlacementSearchService {
    private static final BigDecimal MAX_CTC = new BigDecimal("9999999999.99");
    private static final String FROM = """
        FROM placement_job_roles r
        JOIN placement_drives d ON d.id = r.drive_id
        JOIN companies c ON c.id = d.company_id
        LEFT JOIN placement_eligibility e ON e.role_id = r.id
        WHERE 1 = 1
        """;
    private static final String SELECT = """
        SELECT c.id AS company_id, c.name AS company_name, c.industry, c.headquarters,
               d.id AS drive_id, d.title AS drive_title, d.placement_year, d.drive_date,
               r.id AS role_id, r.title AS role_title, r.employment_type, r.location,
               r.annual_ctc_inr, r.monthly_stipend_inr, e.minimum_cgpa, e.max_active_backlogs,
               e.graduation_year, e.minimum_percentage, e.additional_requirements
        """;

    private final NamedParameterJdbcTemplate jdbc;

    public PlacementSearchService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public PlacementSearchResponse search(PlacementSearchRequest f) {
        validate(f);
        // Start from one role, not one company. Every condition must match that same
        // role and its parent drive. EXISTS prevents duplicates due to skill/branch lists.
        StringBuilder where = new StringBuilder(FROM);
        MapSqlParameterSource params = new MapSqlParameterSource();
        String q = normalized(f.q(), 200, "Keyword");
        if (q != null) {
            where.append("""
                AND (LOWER(c.name) LIKE :q ESCAPE '!' OR LOWER(c.industry) LIKE :q ESCAPE '!'
                  OR LOWER(c.headquarters) LIKE :q ESCAPE '!' OR LOWER(r.title) LIKE :q ESCAPE '!'
                  OR LOWER(r.location) LIKE :q ESCAPE '!' OR LOWER(d.title) LIKE :q ESCAPE '!'
                  OR EXISTS (SELECT 1 FROM placement_role_skills s WHERE s.role_id = r.id
                             AND LOWER(s.skill) LIKE :q ESCAPE '!'))
                """);
            params.addValue("q", contains(q));
        }
        condition(where, params, "LOWER(c.industry) = :industry", "industry", normalized(f.industry(), 150, "Industry"));
        String role = normalized(f.role(), 150, "Role");
        condition(where, params, "LOWER(r.title) LIKE :role ESCAPE '!'", "role", role == null ? null : contains(role));
        String location = normalized(f.location(), 200, "Job location");
        condition(where, params, "LOWER(r.location) LIKE :location ESCAPE '!'", "location", location == null ? null : contains(location));
        condition(where, params, "d.placement_year = :year", "year", f.placementYear());
        condition(where, params, "r.employment_type = :employmentType", "employmentType", f.employmentType() == null ? null : f.employmentType().name());
        condition(where, params, "r.annual_ctc_inr >= :minCtc", "minCtc", f.minCtc());
        condition(where, params, "r.annual_ctc_inr <= :maxCtc", "maxCtc", f.maxCtc());

        Set<String> skills = new LinkedHashSet<>();
        if (f.skills() != null) {
            if (f.skills().length() > 2020) throw new BadRequestException("Skills filter is too long.");
            for (String skill : f.skills().split(",")) {
                String value = normalized(skill, 100, "Skill");
                if (value != null) skills.add(value);
            }
        }
        if (skills.size() > 20) throw new BadRequestException("Select at most 20 distinct skills.");
        int i = 0;
        for (String skill : skills) {
            String key = "skill" + i++;
            // Only the generated parameter name is concatenated, never user input.
            condition(where, params, "EXISTS (SELECT 1 FROM placement_role_skills s WHERE s.role_id = r.id AND LOWER(s.skill) = :" + key + ")", key, skill);
        }
        String branch = normalized(f.branch(), 100, "Branch");
        condition(where, params, "EXISTS (SELECT 1 FROM placement_eligible_branches b WHERE b.eligibility_id = e.id AND LOWER(b.branch) = :branch)", "branch", branch);

        // Missing data is deliberately excluded when a corresponding student filter is supplied.
        condition(where, params, "e.minimum_cgpa <= :cgpa", "cgpa", f.cgpa());
        condition(where, params, "e.max_active_backlogs >= :backlogs", "backlogs", f.backlogs());
        condition(where, params, "e.graduation_year = :graduationYear", "graduationYear", f.graduationYear());
        condition(where, params, "e.minimum_percentage <= :percentage", "percentage", f.percentage());

        long total = jdbc.queryForObject("SELECT COUNT(*) " + where, params, Long.class);
        long pages = total / f.size() + (total % f.size() == 0 ? 0 : 1);
        if (total == 0 || f.page() >= pages) {
            return new PlacementSearchResponse(List.of(), f.page(), f.size(), total, pages);
        }

        params.addValue("limit", f.size()).addValue("offset", (long) f.page() * f.size());
        List<RoleMatch> rows = jdbc.query(SELECT + where + """
            ORDER BY d.placement_year DESC, LOWER(c.name), d.id DESC, r.role_order, r.id
            LIMIT :limit OFFSET :offset
            """, params, (rs, rowNum) -> new RoleMatch(
                rs.getLong("company_id"), rs.getString("company_name"), rs.getString("industry"), rs.getString("headquarters"),
                rs.getLong("drive_id"), rs.getString("drive_title"), rs.getInt("placement_year"), rs.getObject("drive_date", LocalDate.class),
                rs.getLong("role_id"), rs.getString("role_title"), EmploymentType.valueOf(rs.getString("employment_type")), rs.getString("location"),
                rs.getBigDecimal("annual_ctc_inr"), rs.getBigDecimal("monthly_stipend_inr"), rs.getBigDecimal("minimum_cgpa"),
                rs.getObject("max_active_backlogs", Integer.class), rs.getObject("graduation_year", Integer.class),
                rs.getBigDecimal("minimum_percentage"), rs.getString("additional_requirements"),
                new ArrayList<>(), new ArrayList<>()));

        // Fetch all tags in two bounded queries for only the current page.
        if (!rows.isEmpty()) {
            Map<Long, RoleMatch> byId = new LinkedHashMap<>();
            rows.forEach(row -> byId.put(row.roleId(), row));
            MapSqlParameterSource ids = new MapSqlParameterSource("ids", byId.keySet());
            jdbc.query("""
                SELECT role_id, skill FROM placement_role_skills WHERE role_id IN (:ids)
                ORDER BY LOWER(skill), skill
                """, ids, rs -> { byId.get(rs.getLong("role_id")).skills().add(rs.getString("skill")); });
            jdbc.query("""
                SELECT e.role_id, b.branch FROM placement_eligible_branches b
                JOIN placement_eligibility e ON e.id = b.eligibility_id
                WHERE e.role_id IN (:ids) ORDER BY LOWER(b.branch), b.branch
                """, ids, rs -> { byId.get(rs.getLong("role_id")).eligibleBranches().add(rs.getString("branch")); });
        }
        return new PlacementSearchResponse(rows, f.page(), f.size(), total, pages);
    }

    private static void condition(StringBuilder sql, MapSqlParameterSource params, String predicate, String key, Object value) {
        if (value != null) {
            sql.append(" AND ").append(predicate).append('\n');
            params.addValue(key, value);
        }
    }

    private static String normalized(String input, int max, String label) {
        if (input == null || input.isBlank()) return null;
        if (input.length() > max) throw new BadRequestException(label + " must not exceed " + max + " characters.");
        return input.trim().toLowerCase(Locale.ROOT);
    }

    private static String contains(String text) {
        return "%" + text.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
    }

    private static void validate(PlacementSearchRequest f) {
        if (f.page() < 0 || f.size() < 1 || f.size() > 100) {
            throw new BadRequestException("Page must be non-negative and size must be between 1 and 100.");
        }
        range(f.placementYear(), 1990, 2100, "Placement year");
        range(f.graduationYear(), 1990, 2100, "Graduation year");
        range(f.backlogs(), 0, Integer.MAX_VALUE, "Active backlogs");
        decimal(f.minCtc(), MAX_CTC, "Minimum CTC");
        decimal(f.maxCtc(), MAX_CTC, "Maximum CTC");
        decimal(f.cgpa(), BigDecimal.TEN, "CGPA");
        decimal(f.percentage(), new BigDecimal("100"), "Percentage");
        if (f.minCtc() != null && f.maxCtc() != null && f.minCtc().compareTo(f.maxCtc()) > 0) {
            throw new BadRequestException("Minimum CTC cannot exceed maximum CTC.");
        }
    }

    private static void range(Integer value, int min, int max, String label) {
        if (value != null && (value < min || value > max)) {
            throw new BadRequestException(label + " must be between " + min + " and " + max + ".");
        }
    }

    private static void decimal(BigDecimal value, BigDecimal max, String label) {
        if (value != null && (value.signum() < 0 || value.compareTo(max) > 0 || value.scale() > 2)) {
            throw new BadRequestException(label + " must be between 0 and " + max + " with at most two decimal places.");
        }
    }
}
