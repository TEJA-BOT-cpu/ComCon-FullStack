package com.comcon;

import com.comcon.dto.PlacementSearchRequest;
import com.comcon.dto.PlacementSearchResponse;
import com.comcon.entity.EmploymentType;
import com.comcon.exception.BadRequestException;
import com.comcon.service.PlacementSearchService;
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

class PlacementSearchServiceTests {
    private Connection connection;
    private PlacementSearchService service;

    @BeforeEach
    void setUp() throws Exception {
        JdbcDataSource source = new JdbcDataSource();
        source.setURL("jdbc:h2:mem:search_" + UUID.randomUUID() + ";MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH");
        source.setUser("sa");
        connection = source.getConnection();
        try (var statement = connection.createStatement()) {
            statement.execute("CREATE TABLE companies (id BIGSERIAL PRIMARY KEY, name VARCHAR(200) NOT NULL, industry VARCHAR(150), headquarters VARCHAR(200))");
            statement.execute("INSERT INTO companies(name, industry, headquarters) VALUES ('Example Software','IT','Hyderabad'),('Legacy Company','IT','Pune')");
            try (var stream = getClass().getResourceAsStream("/db/migration/V2__expand_company_schema.sql")) {
                assertNotNull(stream);
                RunScript.execute(connection, new InputStreamReader(stream, StandardCharsets.UTF_8));
            }
            statement.execute("INSERT INTO placement_drives(company_id, placement_year, title) VALUES (1,2026,'Campus Drive'),(1,2027,'New Drive')");
            statement.execute("""
                INSERT INTO placement_job_roles(drive_id, role_order, title, employment_type, location, annual_ctc_inr, monthly_stipend_inr)
                VALUES (1,1,'Engineer','FULL_TIME','Hyderabad',800000,NULL),(1,2,'Intern','INTERNSHIP','Pune',NULL,20000),
                       (2,1,'Analyst','FULL_TIME','Pune',500000,NULL)
                """);
            statement.execute("INSERT INTO placement_role_skills(role_id,skill) VALUES (1,'Java'),(1,'SQL'),(3,'Python'),(3,'SQL')");
            statement.execute("INSERT INTO placement_eligibility(role_id,minimum_cgpa,max_active_backlogs,graduation_year,minimum_percentage) VALUES (1,7.5,0,2026,NULL),(3,8,1,2027,70)");
            statement.execute("INSERT INTO placement_eligible_branches(eligibility_id,branch) VALUES (1,'CSE'),(1,'ECE'),(2,'IT')");
        }
        service = new PlacementSearchService(new NamedParameterJdbcTemplate(source));
    }

    @AfterEach
    void close() throws Exception {
        connection.close();
    }

    private PlacementSearchResponse search(String q, Integer year, EmploymentType type, BigDecimal min, String skills,
                                           String branch, BigDecimal cgpa, Integer backlogs, int page, int size) {
        return service.search(new PlacementSearchRequest(q, null, null, null, year, type, min, null, skills,
            branch, cgpa, backlogs, null, null, page, size));
    }

    @Test
    void combinedFiltersAndTags() {
        var result = service.search(new PlacementSearchRequest(" example ", "it", "engineer", "hyd", 2026,
            EmploymentType.FULL_TIME, new BigDecimal("700000"), new BigDecimal("900000"), "SQL, java, JAVA", "cse",
            new BigDecimal("8"), 0, 2026, null, 0, 20));
        assertEquals(1, result.totalElements());
        var row = result.items().getFirst();
        assertEquals("Engineer", row.roleTitle());
        assertEquals("Example Software", row.companyName());
        assertEquals(java.util.List.of("Java", "SQL"), row.skills());
        assertEquals(java.util.List.of("CSE", "ECE"), row.eligibleBranches());
        assertEquals(0, row.annualCtcInr().compareTo(new BigDecimal("800000")));
        assertEquals(0, row.maxActiveBacklogs());
        assertNull(row.monthlyStipendInr());
    }

    @Test
    void differentRolesOrDrivesCannotCombineAndMissingIsNotZero() {
        BigDecimal eight = new BigDecimal("8");
        assertEquals(0, search(null, null, EmploymentType.INTERNSHIP, BigDecimal.ZERO, null, null, null, null, 0, 20).totalElements());
        assertEquals(0, search(null, 2027, null, null, "Java", null, null, null, 0, 20).totalElements());
        assertEquals(0, search(null, null, null, null, "Java,Python", null, null, null, 0, 20).totalElements());
        assertEquals(0, search(null, null, EmploymentType.INTERNSHIP, null, null, null, eight, null, 0, 20).totalElements());
        assertEquals(1, search(null, null, null, null, null, null, eight, 1, 0, 20).totalElements());
        assertEquals(1, search(null, null, EmploymentType.INTERNSHIP, null, null, null, null, null, 0, 20).totalElements());
    }

    @Test
    void paginationAndLiteralKeywordSearch() {
        var page0 = search(null, null, null, null, null, null, null, null, 0, 1);
        assertEquals(3, page0.totalElements());
        assertEquals(3, page0.totalPages());
        assertEquals("Analyst", page0.items().getFirst().roleTitle());
        assertEquals("Engineer", search(null, null, null, null, null, null, null, null, 1, 1).items().getFirst().roleTitle());
        assertTrue(search(null, null, null, null, null, null, null, null, 3, 1).items().isEmpty());
        assertEquals(0, search("%", null, null, null, null, null, null, null, 0, 20).totalElements());
        assertEquals(0, search("' OR 1=1 --", null, null, null, null, null, null, null, 0, 20).totalElements());
        assertThrows(BadRequestException.class, () -> search(null, null, null, null, null, null, new BigDecimal("11"), null, 0, 20));
    }
}
