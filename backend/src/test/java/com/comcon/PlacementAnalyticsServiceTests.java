package com.comcon;

import com.comcon.dto.PlacementAnalyticsResponse.CompanyStats;
import com.comcon.dto.PlacementAnalyticsResponse.Summary;
import com.comcon.exception.BadRequestException;
import com.comcon.service.PlacementAnalyticsService;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.util.UUID;
import org.h2.jdbcx.JdbcDataSource;
import org.h2.tools.RunScript;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;

import static org.junit.jupiter.api.Assertions.*;

class PlacementAnalyticsServiceTests {
    private Connection connection;
    private PlacementAnalyticsService service;

    @BeforeEach
    void setUp() throws Exception {
        JdbcDataSource source = new JdbcDataSource();
        source.setURL("jdbc:h2:mem:analytics_" + UUID.randomUUID() + ";MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH");
        source.setUser("sa");
        connection = source.getConnection();
        try (var statement = connection.createStatement()) {
            statement.execute("CREATE TABLE companies (id BIGSERIAL PRIMARY KEY, name VARCHAR(200) NOT NULL, industry VARCHAR(150))");
            statement.execute("INSERT INTO companies(name, industry) VALUES ('Alpha','IT'),('Beta','FinTech'),('Legacy','IT'),('No outcomes','IT')");
            try (var stream = getClass().getResourceAsStream("/db/migration/V2__expand_company_schema.sql")) {
                assertNotNull(stream);
                RunScript.execute(connection, new InputStreamReader(stream, StandardCharsets.UTF_8));
            }
            statement.execute("""
                INSERT INTO placement_drives(company_id, placement_year, title)
                VALUES (1,2026,'Drive 1'),(1,2027,'Drive 2'),(2,2027,'Drive 3'),(4,2028,'Drive 4')
                """);
            statement.execute("""
                INSERT INTO placement_job_roles(drive_id, role_order, title, employment_type, annual_ctc_inr, monthly_stipend_inr)
                VALUES (1,1,'Engineer','FULL_TIME',800000,NULL),(1,2,'Intern','INTERNSHIP',NULL,20000),
                    (2,1,'Developer','FULL_TIME',1200000,NULL),(3,1,'Analyst','FULL_TIME',400000,NULL),
                    (4,1,'Unknown','FULL_TIME',NULL,NULL)
                """);
            statement.execute("""
                INSERT INTO placement_role_skills(role_id,skill) VALUES
                    (1,'Java'),(1,'JAVA'),(1,'SQL'),(2,'SQL'),(3,'Java'),(4,'Python')
                """);
            statement.execute("INSERT INTO placement_records(role_id,applied_count,shortlisted_count,selected_count) VALUES (1,100,30,10),(3,50,20,5),(4,20,0,0)");
            statement.execute("INSERT INTO placement_eligibility(role_id) VALUES (1)");
            statement.execute("INSERT INTO placement_eligible_branches(eligibility_id,branch) VALUES (1,'CSE'),(1,'ECE')");
            statement.execute("INSERT INTO placement_recruitment_rounds(role_id,round_number,name,round_type) VALUES (1,1,'OA','CODING'),(1,2,'Interview','TECHNICAL')");
        }
        service = new PlacementAnalyticsService(new NamedParameterJdbcTemplate(source));
    }
    @AfterEach
    void close() throws Exception { connection.close(); }

    @Test
    void aggregatesAcrossYearsWithoutDuplicateRoleCounts() {
        var data = service.getAnalytics(null);
        Summary s = data.summary();
        assertNull(data.placementYear());
        assertEquals(3, s.companyCount()); // legacy company is not counted
        assertEquals(4, s.driveCount());
        assertEquals(5, s.roleCount());
        assertEquals(3, s.reportedOutcomeRoles());
        assertEquals(170L, s.appliedCount());
        assertEquals(50L, s.shortlistedCount());
        assertEquals(15L, s.selectedCount());
        assertEquals(new BigDecimal("8.82"), s.selectionRatePercent());
        assertEquals(3, s.reportedCtcRoles());
        assertEquals(0, s.minimumCtcInr().compareTo(new BigDecimal("400000")));
        assertEquals(new BigDecimal("800000.00"), s.averageCtcInr());
        assertEquals(0, s.maximumCtcInr().compareTo(new BigDecimal("1200000")));
        assertEquals(java.util.List.of(2026, 2027, 2028), data.yearlyTrends().stream().map(t -> t.placementYear()).toList());
        assertEquals(java.util.List.of("Alpha", "Beta", "No outcomes"), data.companies().stream().map(CompanyStats::companyName).toList());
        assertEquals(0L, data.companies().get(1).summary().selectedCount());
        assertNull(data.companies().get(2).summary().selectedCount());
        assertEquals(2L, data.topSkills().stream().filter(t -> t.skill().equalsIgnoreCase("JAVA")).findFirst().orElseThrow().roleCount());
        assertEquals(2L, data.topSkills().stream().filter(t -> t.skill().equalsIgnoreCase("SQL")).findFirst().orElseThrow().roleCount());
    }

    @Test
    void yearFilterChangesAllSummariesExceptHistoricalTrends() {
        var data = service.getAnalytics(2027);
        assertEquals(2027, data.placementYear());
        assertEquals(2, data.summary().companyCount());
        assertEquals(2, data.summary().driveCount());
        assertEquals(2, data.summary().roleCount());
        assertEquals(2, data.summary().reportedOutcomeRoles());
        assertEquals(70L, data.summary().appliedCount());
        assertEquals(5L, data.summary().selectedCount());
        assertEquals(new BigDecimal("7.14"), data.summary().selectionRatePercent());
        assertEquals(new BigDecimal("800000.00"), data.summary().averageCtcInr());
        assertEquals(3, data.yearlyTrends().size());
        assertEquals(2, data.companies().size());
        assertEquals(2, data.topSkills().size());
        assertTrue(data.topSkills().stream().noneMatch(skill -> skill.skill().equalsIgnoreCase("SQL")));
    }

    @Test
    void unknownValuesRemainNullAndNoDataIsNotAReportedZero() {
        var unknown = service.getAnalytics(2028).summary();
        assertEquals(1, unknown.roleCount());
        assertEquals(0, unknown.reportedOutcomeRoles());
        assertNull(unknown.appliedCount());
        assertNull(unknown.selectedCount());
        assertNull(unknown.selectionRatePercent());
        assertEquals(0, unknown.reportedCtcRoles());
        assertNull(unknown.minimumCtcInr());
        assertNull(unknown.averageCtcInr());
        assertNull(unknown.maximumCtcInr());
        var empty = service.getAnalytics(1990);
        assertEquals(0, empty.summary().driveCount());
        assertNull(empty.summary().selectedCount());
        assertTrue(empty.companies().isEmpty());
        assertTrue(empty.topSkills().isEmpty());
        assertEquals(3, empty.yearlyTrends().size());
        assertThrows(BadRequestException.class, () -> service.getAnalytics(2101));
    }

    @Test
    void reportedZeroApplicationsHasNoRate() throws Exception {
        try (var st = connection.createStatement()) {
            st.execute("INSERT INTO placement_records(role_id,applied_count,shortlisted_count,selected_count) VALUES (5,0,0,0)");
            st.execute("UPDATE placement_job_roles SET annual_ctc_inr=0 WHERE id=5");
        }
        Summary s = service.getAnalytics(2028).summary();
        assertEquals(1, s.reportedOutcomeRoles());
        assertEquals(0L, s.appliedCount());
        assertEquals(0L, s.selectedCount());
        assertNull(s.selectionRatePercent());
        assertEquals(1, s.reportedCtcRoles());
        assertEquals(new BigDecimal("0.00"), s.averageCtcInr());
    }
}
