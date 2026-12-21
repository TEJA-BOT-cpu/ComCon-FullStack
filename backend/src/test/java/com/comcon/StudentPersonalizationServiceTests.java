package com.comcon;

import static org.junit.jupiter.api.Assertions.*;

import com.comcon.dto.StudentProfile;
import com.comcon.dto.StudentRecommendationsResponse.EligibilityStatus;
import com.comcon.exception.BadRequestException;
import com.comcon.exception.ResourceNotFoundException;
import com.comcon.service.PlacementSearchService;
import com.comcon.service.StudentPersonalizationService;
import com.comcon.service.StudentRecommendationsService;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

class StudentPersonalizationServiceTests {
    private SingleConnectionDataSource ds;
    private JdbcTemplate sql;
    private StudentPersonalizationService students;
    private StudentRecommendationsService recommendations;

    @BeforeEach
    void setUp() {
        ds = new SingleConnectionDataSource("jdbc:h2:mem:student_" + UUID.randomUUID()
            + ";MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH", "sa", "", true);
        sql = new JdbcTemplate(ds);
        sql.execute("CREATE TABLE users(id BIGINT PRIMARY KEY)");
        sql.execute("CREATE TABLE companies(id BIGINT PRIMARY KEY, name VARCHAR(200), industry VARCHAR(150), headquarters VARCHAR(200), logo_url VARCHAR(1024))");
        sql.execute("INSERT INTO users VALUES (1),(2),(3)");
        sql.execute("INSERT INTO companies VALUES (7,'Example Software','IT','Hyderabad',NULL),(8,'Other Company','IT','Pune','https://example.com/logo.png')");
        for (String script : List.of("V2__expand_company_schema.sql", "V3__company_logos.sql", "V4__student_personalization.sql")) {
            new ResourceDatabasePopulator(new ClassPathResource("db/migration/" + script)).execute(ds);
        }
        sql.execute("INSERT INTO placement_drives(company_id,placement_year,title) VALUES (7,2027,'Current'),(8,2026,'Previous')");
        sql.execute("""
            INSERT INTO placement_job_roles(drive_id,role_order,title,employment_type)
            VALUES (1,1,'Engineer','FULL_TIME'),(1,2,'Intern','INTERNSHIP'),(1,3,'Analyst','FULL_TIME'),(1,4,'Developer','FULL_TIME'),(2,1,'Old Engineer','FULL_TIME')
            """);
        sql.execute("INSERT INTO placement_eligibility(role_id,minimum_cgpa) VALUES (1,7.5)");
        sql.execute("UPDATE placement_eligibility SET max_active_backlogs=0,graduation_year=2027 WHERE role_id=1");
        sql.execute("INSERT INTO placement_eligible_branches(eligibility_id,branch) VALUES (1,'CSE')");
        sql.execute("INSERT INTO placement_eligibility(role_id,minimum_cgpa,minimum_percentage) VALUES (3,9,80)");
        sql.execute("INSERT INTO placement_eligibility(role_id,minimum_cgpa,additional_requirements) VALUES (4,6,'Check degree documentation')");
        sql.execute("INSERT INTO placement_role_skills(role_id,skill) VALUES (1,'Java'),(1,'SQL'),(3,'Java'),(4,'Python')");
        var jdbc = new NamedParameterJdbcTemplate(ds);
        students = new StudentPersonalizationService(jdbc);
        recommendations = new StudentRecommendationsService(jdbc, students, new PlacementSearchService(jdbc));
    }

    @AfterEach
    void close() { ds.destroy(); }

    private StudentProfile profile() {
        return new StudentProfile(" cse ",2027,new BigDecimal("8.50"),null,0,List.of(" Java ","java","React"));
    }

    @Test
    void profileIsPrivateNormalizedAndCanBeCleared() {
        assertEquals(StudentProfile.empty(), students.getProfile(1L));
        var saved = students.saveProfile(1L, profile());
        assertEquals("cse", saved.branch());
        assertEquals(List.of("Java","React"), saved.skills());
        assertEquals(0, saved.activeBacklogs());
        assertNull(saved.percentage());
        assertEquals(StudentProfile.empty(), students.getProfile(2L));
        students.saveProfile(2L, new StudentProfile("ECE",2028,null,null,null,List.of("Python")));
        students.saveProfile(1L,new StudentProfile("CSE",2027,null,null,null,List.of("SQL")));
        assertEquals(List.of("SQL"), students.getProfile(1L).skills());
        assertEquals(List.of("Python"), students.getProfile(2L).skills());
        students.saveCompany(1L,7L);
        students.clearProfile(1L);
        assertEquals(StudentProfile.empty(), students.getProfile(1L));
        assertTrue(students.isSaved(1L,7L));
    }

    @Test
    void rejectsInvalidAcademicValuesWithoutOverwritingProfile() {
        students.saveProfile(1L,profile());
        assertThrows(BadRequestException.class, () -> students.saveProfile(1L,new StudentProfile("CSE",2027,new BigDecimal("10.1"),null,0,List.of())));
        assertThrows(BadRequestException.class, () -> students.saveProfile(1L,new StudentProfile("CSE",2027,null,new BigDecimal("100.01"),0,List.of())));
        assertThrows(BadRequestException.class, () -> students.saveProfile(1L,new StudentProfile("CSE",2027,null,null,-1,List.of())));
        assertThrows(BadRequestException.class, () -> students.saveProfile(1L,new StudentProfile("CSE",2027,null,null,0,List.of("x".repeat(101)))));
        assertEquals(List.of("Java","React"), students.getProfile(1L).skills());
    }

    @Test
    void bookmarksAreOwnerScopedIdempotentAndCascade() {
        students.saveCompany(1L,7L); students.saveCompany(1L,7L);
        students.saveCompany(2L,7L); students.saveCompany(2L,8L);
        assertEquals(1,students.savedCompanies(1L).size());
        assertEquals(2,students.savedCompanies(2L).size());
        assertFalse(students.isSaved(3L,7L));
        assertThrows(ResourceNotFoundException.class, () -> students.saveCompany(1L,999L));
        students.removeCompany(1L,7L); students.removeCompany(1L,7L);
        assertTrue(students.isSaved(2L,7L));
        sql.update("DELETE FROM companies WHERE id=7");
        assertFalse(students.isSaved(2L,7L));
        students.saveProfile(2L,profile());
        sql.update("DELETE FROM users WHERE id=2");
        assertEquals(StudentProfile.empty(),students.getProfile(2L));
        assertTrue(students.savedCompanies(2L).isEmpty());
    }

    @Test
    void matchesRolesIndividuallyAndRanksBeforePaging() {
        students.saveProfile(1L,profile());
        var result = recommendations.recommend(1L,null,0,2);
        assertEquals(List.of(2027,2026), result.availableYears());
        assertEquals(2027,result.placementYear());
        assertEquals(4,result.totalElements());
        assertEquals(1,result.meetsCriteriaCount());
        assertEquals(2,result.reviewRequiredCount());
        assertEquals(1,result.notEligibleCount());
        var first = result.items().getFirst();
        assertEquals("Engineer",first.role().roleTitle());
        assertEquals(EligibilityStatus.MEETS_LISTED_CRITERIA,first.eligibilityStatus());
        assertEquals(50,first.skillMatchPercent());
        assertEquals(List.of("Java"),first.matchedSkills());
        assertEquals(List.of("SQL"),first.skillsToReview());
        assertEquals("Developer",result.items().get(1).role().roleTitle());
        assertEquals(0,result.items().get(1).skillMatchPercent());
        assertEquals(EligibilityStatus.REVIEW_REQUIRED,result.items().get(1).eligibilityStatus());

        var secondPage = recommendations.recommend(1L,2027,1,2);
        assertEquals("Intern",secondPage.items().getFirst().role().roleTitle());
        assertNull(secondPage.items().getFirst().skillMatchPercent());
        assertEquals(EligibilityStatus.NOT_ELIGIBLE,secondPage.items().get(1).eligibilityStatus());
        assertTrue(secondPage.items().get(1).reasons().stream().anyMatch(r -> r.contains("Percentage") || r.contains("percentage")));
        assertEquals(1,recommendations.recommend(1L,2026,0,12).totalElements());
        assertTrue(recommendations.recommend(1L,2025,0,12).items().isEmpty());
        assertThrows(BadRequestException.class,() -> recommendations.recommend(1L,2027,0,100));
    }

    @Test
    void missingProfileNeverCreatesASkillScoreOrFalseEligibility() {
        var result = recommendations.recommend(3L,2027,0,12);
        assertEquals(0,result.meetsCriteriaCount());
        assertEquals(0,result.notEligibleCount());
        assertEquals(4,result.reviewRequiredCount());
        assertTrue(result.items().stream().allMatch(r -> r.skillMatchPercent() == null));
    }
}
