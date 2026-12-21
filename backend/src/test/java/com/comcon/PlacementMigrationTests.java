package com.comcon;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.DriverManager;
import java.sql.SQLException;
import org.h2.tools.RunScript;
import org.junit.jupiter.api.Test;

class PlacementMigrationTests {
    @Test
    void v2IsAdditiveAndEnforcesRelationshipsInPostgresqlCompatibilityMode() throws Exception {
        // This is a SQL smoke test, not a substitute for running Flyway on actual PostgreSQL.
        try (var connection = DriverManager.getConnection(
                "jdbc:h2:mem:placement_migration;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE", "sa", "");
             var statement = connection.createStatement()) {
            statement.execute("CREATE TABLE companies (id BIGSERIAL PRIMARY KEY, name VARCHAR(200) NOT NULL)");
            statement.execute("INSERT INTO companies(name) VALUES ('Legacy company')");
            try (var stream = getClass().getResourceAsStream("/db/migration/V2__expand_company_schema.sql")) {
                assertThat(stream).isNotNull();
                RunScript.execute(connection, new InputStreamReader(stream, StandardCharsets.UTF_8));
            }

            try (var result = statement.executeQuery("SELECT name, founded_year FROM companies")) {
                assertThat(result.next()).isTrue();
                assertThat(result.getString("name")).isEqualTo("Legacy company");
                assertThat(result.getObject("founded_year")).isNull();
            }

            statement.executeUpdate("INSERT INTO placement_drives(company_id, placement_year, title) VALUES (1, 2026, 'Drive')");
            statement.executeUpdate("INSERT INTO placement_job_roles(drive_id, role_order, title, employment_type) VALUES (1, 1, 'Engineer', 'FULL_TIME')");
            statement.executeUpdate("INSERT INTO placement_eligibility(role_id, minimum_cgpa) VALUES (1, 7.0)");
            statement.executeUpdate("INSERT INTO placement_eligible_branches(eligibility_id, branch) VALUES (1, 'CSE')");
            statement.executeUpdate("INSERT INTO placement_role_skills(role_id, skill) VALUES (1, 'Java')");
            statement.executeUpdate("INSERT INTO placement_recruitment_rounds(role_id, round_number, name, round_type) VALUES (1, 1, 'OA', 'CODING')");

            assertThatThrownBy(() -> statement.executeUpdate(
                "INSERT INTO placement_records(role_id, applied_count, shortlisted_count, selected_count) VALUES (1, 10, 5, 6)"))
                .isInstanceOf(SQLException.class);
            statement.executeUpdate("INSERT INTO placement_records(role_id, applied_count, shortlisted_count, selected_count) VALUES (1, 10, 5, 2)");

            statement.executeUpdate("DELETE FROM companies WHERE id=1");
            for (String table : new String[] {"placement_drives", "placement_job_roles", "placement_eligibility",
                    "placement_eligible_branches", "placement_role_skills", "placement_recruitment_rounds", "placement_records"}) {
                try (var rows = statement.executeQuery("SELECT COUNT(*) FROM " + table)) {
                    assertThat(rows.next()).isTrue();
                    assertThat(rows.getLong(1)).as("cascade removal: " + table).isZero();
                }
            }
        }
    }
}
