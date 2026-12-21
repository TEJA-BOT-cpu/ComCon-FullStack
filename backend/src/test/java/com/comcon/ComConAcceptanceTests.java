package com.comcon;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.comcon.config.ComConUserPrincipal;
import com.comcon.entity.Company;
import com.comcon.entity.Role;
import com.comcon.entity.User;
import com.comcon.repo.AlumniExperienceRepository;
import com.comcon.repo.CompanyRepository;
import com.comcon.repo.PlacementDriveRepository;
import com.comcon.repo.UserRepository;
import com.comcon.service.CustomOidcUserService;
import java.time.Instant;
import java.util.Base64;
import javax.sql.DataSource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ComConAcceptanceTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CompanyRepository companyRepository;

    @Autowired
    private AlumniExperienceRepository alumniExperienceRepository;

    @Autowired
    private PlacementDriveRepository placementDriveRepository;

    @Autowired
    private CustomOidcUserService customOidcUserService;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private DataSource dataSource;

    private User adminA;
    private User userB;
    private User userC;
    private Company seededCompany;

    @BeforeEach
    void setUp() {
        // The test profile uses Hibernate for JPA tables and disables Flyway.
        // Execute the real V3 migration for the separate JDBC-managed logo table.
        new JdbcTemplate(dataSource).execute("DROP TABLE IF EXISTS company_logos");
        new ResourceDatabasePopulator(new ClassPathResource("db/migration/V3__company_logos.sql")).execute(dataSource);
        new JdbcTemplate(dataSource).execute("DROP TABLE IF EXISTS saved_companies");
        new JdbcTemplate(dataSource).execute("DROP TABLE IF EXISTS student_skills");
        new JdbcTemplate(dataSource).execute("DROP TABLE IF EXISTS student_profiles");
        new ResourceDatabasePopulator(new ClassPathResource("db/migration/V4__student_personalization.sql")).execute(dataSource);
        new JdbcTemplate(dataSource).execute("DROP TABLE IF EXISTS student_notification_reads");
        new JdbcTemplate(dataSource).execute("DROP TABLE IF EXISTS placement_drive_events");
        alumniExperienceRepository.deleteAll();
        companyRepository.deleteAll();
        userRepository.deleteAll();
        new ResourceDatabasePopulator(new ClassPathResource("db/migration/V5__upcoming_drives_and_notifications.sql")).execute(dataSource);

        adminA = createUser("Admin Alice", "admin.alice@college.edu", Role.ADMIN);
        userB = createUser("Student Bob", "student.bob@college.edu", Role.USER);
        userC = createUser("Student Carol", "student.carol@college.edu", Role.USER);

        Company company = new Company();
        company.setName("Acme Engineering");
        company.setIndustry("Cloud Software");
        company.setHeadquarters("Bengaluru, India");
        company.setWebsite("https://acme.example.com");
        company.setDescription("Enterprise software engineering organization.");
        company.setJobRoles("Software Engineer, Site Reliability Engineer");
        company.setRecruitmentProcess("Online Assessment -> 2 Technical Rounds -> Managerial Round");
        company.setEligibilityCriteria("B.Tech / M.Tech CSE, IT, ECE");
        company.setRequiredSkills("Java, Spring Boot, PostgreSQL, TypeScript");
        company.setPreparationInfo("Focus on DSA, system design basics, and SQL optimization.");
        company.setFeatured(true);
        seededCompany = companyRepository.save(company);
    }

    private User createUser(String name, String email, Role role) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setProfileImage("https://example.com/avatar.png");
        u.setRole(role);
        u.setGoogleSub("sub-" + email);
        return userRepository.save(u);
    }

    private MockHttpSession sessionFor(User user) {
        ComConUserPrincipal principal = new ComConUserPrincipal(user, (OidcUser) null);
        OAuth2AuthenticationToken auth = new OAuth2AuthenticationToken(
            principal,
            principal.getAuthorities(),
            "google"
        );
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(
            HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
            new SecurityContextImpl(auth)
        );
        return session;
    }

    private OidcUser buildGoogleOidcUser(String email, boolean verified, String name, String sub) {
        OidcIdToken idToken = new OidcIdToken(
            "mock-id-token",
            Instant.now(),
            Instant.now().plusSeconds(3600),
            Map.of(
                "sub", sub,
                "email", email,
                "email_verified", verified,
                "name", name,
                "picture", "https://example.com/google-pic.jpg"
            )
        );
        return new DefaultOidcUser(List.of(), idToken);
    }

    @Test
    void oidcLoginVerifiesEmailNormalizesPreventsDuplicatesAndPreservesAdminRole() {
        // Unverified Google email must be rejected
        OidcUser unverified = buildGoogleOidcUser("unverified@college.edu", false, "Unverified", "sub-1");
        assertThatThrownBy(() -> customOidcUserService.processOidcUser(unverified))
            .isInstanceOf(OAuth2AuthenticationException.class);

        // New user gets USER role by default, email is normalized
        OidcUser newUserOidc = buildGoogleOidcUser("  New.Student@College.EDU ", true, "New Student", "sub-new");
        ComConUserPrincipal newPrincipal = customOidcUserService.processOidcUser(newUserOidc);
        assertThat(newPrincipal.getRole()).isEqualTo(Role.USER);
        assertThat(newPrincipal.getEmail()).isEqualTo("new.student@college.edu");

        // Second login with different casing reuses existing account (no duplicate)
        OidcUser repeatOidc = buildGoogleOidcUser("NEW.STUDENT@college.edu", true, "New Student Updated", "sub-new");
        ComConUserPrincipal repeatPrincipal = customOidcUserService.processOidcUser(repeatOidc);
        assertThat(repeatPrincipal.getUserId()).isEqualTo(newPrincipal.getUserId());
        assertThat(repeatPrincipal.getRole()).isEqualTo(Role.USER);

        // Existing ADMIN preserves ADMIN role on subsequent OIDC login
        OidcUser adminOidc = buildGoogleOidcUser("ADMIN.ALICE@college.edu", true, "Admin Alice", "sub-admin");
        ComConUserPrincipal adminPrincipal = customOidcUserService.processOidcUser(adminOidc);
        assertThat(adminPrincipal.getUserId()).isEqualTo(adminA.getId());
        assertThat(adminPrincipal.getRole()).isEqualTo(Role.ADMIN);
    }

    @Test
    void unauthenticatedVisitorsCanBrowseCompaniesButAreBlockedFromAuthAndAdminApis() throws Exception {
        mockMvc.perform(get("/api/companies"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("Acme Engineering"));

        mockMvc.perform(get("/api/companies/" + seededCompany.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("Acme Engineering"));

        // Must return 401 JSON instead of redirecting to Google OAuth
        mockMvc.perform(get("/api/auth/me"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(get("/api/admin/users"))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/companies").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"TestCo","industry":"Tech","headquarters":"NYC","description":"Desc"}
                    """))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/companies/" + seededCompany.getId() + "/experiences").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"graduationYear":2025,"department":"CSE","jobRole":"SDE","placementYear":2025,"interviewDifficulty":"MEDIUM","recruitmentProcess":"2 rounds","overallExperience":"Good","rating":4}
                    """))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void adminCanManageCompaniesUsersAndStats() throws Exception {
        MockHttpSession adminSession = sessionFor(adminA);

        mockMvc.perform(get("/api/auth/me").session(adminSession))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.role").value("ADMIN"))
            .andExpect(jsonPath("$.email").value("admin.alice@college.edu"));

        mockMvc.perform(get("/api/admin/stats").session(adminSession))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalCompanies").value(1))
            .andExpect(jsonPath("$.totalUsers").value(3))
            .andExpect(jsonPath("$.totalAdmins").value(1));

        mockMvc.perform(get("/api/admin/users").session(adminSession))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(3));

        // Create company
        MvcResult createResult = mockMvc.perform(post("/api/companies").session(adminSession).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "name": "Nova Systems",
                      "industry": "FinTech",
                      "headquarters": "Hyderabad, India",
                      "website": "https://novasystems.example.com",
                      "description": "Financial infrastructure company.",
                      "featured": false
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.name").value("Nova Systems"))
            .andReturn();

        JsonNode createdJson = objectMapper.readTree(createResult.getResponse().getContentAsString());
        long createdId = createdJson.get("id").asLong();

        // Duplicate name returns 409 Conflict
        mockMvc.perform(post("/api/companies").session(adminSession).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "name": "nova systems",
                      "industry": "FinTech",
                      "headquarters": "Hyderabad, India",
                      "description": "Duplicate test"
                    }
                    """))
            .andExpect(status().isConflict());

        // Reject unsafe javascript: URL
        mockMvc.perform(post("/api/companies").session(adminSession).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "name": "UnsafeCo",
                      "industry": "Tech",
                      "headquarters": "Pune",
                      "website": "javascript:alert(1)",
                      "description": "XSS check"
                    }
                    """))
            .andExpect(status().isBadRequest());

        // Update company
        mockMvc.perform(put("/api/companies/" + createdId).session(adminSession).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "name": "Nova Systems Global",
                      "industry": "FinTech",
                      "headquarters": "Hyderabad, India",
                      "description": "Updated description",
                      "featured": true
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("Nova Systems Global"))
            .andExpect(jsonPath("$.featured").value(true));

        // Delete company
        mockMvc.perform(delete("/api/companies/" + createdId).session(adminSession).with(csrf()))
            .andExpect(status().isNoContent());

        // Missing company returns 404
        mockMvc.perform(get("/api/companies/" + createdId))
            .andExpect(status().isNotFound());
    }

    @Test
    void bothNormalUsersAreStrictlyBlockedFromAdminAndCompanyWriteApis() throws Exception {
        for (User normalUser : List.of(userB, userC)) {
            MockHttpSession userSession = sessionFor(normalUser);

            mockMvc.perform(get("/api/auth/me").session(userSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("USER"));

            mockMvc.perform(get("/api/companies").session(userSession))
                .andExpect(status().isOk());

            mockMvc.perform(post("/api/companies").session(userSession).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {"name":"ForbiddenCo","industry":"Tech","headquarters":"Delhi","description":"Blocked"}
                        """))
                .andExpect(status().isForbidden());

            mockMvc.perform(put("/api/companies/" + seededCompany.getId()).session(userSession).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {"name":"Acme Edited","industry":"Tech","headquarters":"Delhi","description":"Blocked"}
                        """))
                .andExpect(status().isForbidden());

            mockMvc.perform(delete("/api/companies/" + seededCompany.getId()).session(userSession).with(csrf()))
                .andExpect(status().isForbidden());

            mockMvc.perform(get("/api/admin/users").session(userSession))
                .andExpect(status().isForbidden());

            mockMvc.perform(get("/api/admin/stats").session(userSession))
                .andExpect(status().isForbidden());

            mockMvc.perform(put("/api/admin/users/" + normalUser.getId() + "/role").session(userSession).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {"role":"ADMIN"}
                        """))
                .andExpect(status().isForbidden());
        }
    }

    @Test
    void usersCanSubmitExperiencesWithBackendEnforcedVerificationAndNoImpersonation() throws Exception {
        MockHttpSession userBSession = sessionFor(userB);

        // Even if client tries to pass verified: false or another authorName, backend enforces verified=true and authenticated user
        MvcResult result = mockMvc.perform(
                post("/api/companies/" + seededCompany.getId() + "/experiences")
                    .session(userBSession)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {
                          "authorName": "Admin Alice",
                          "graduationYear": 2025,
                          "department": "Computer Science",
                          "jobRole": "Software Engineer",
                          "placementYear": 2025,
                          "interviewDifficulty": "MEDIUM",
                          "recruitmentProcess": "OA + 2 technical + HR",
                          "interviewQuestions": "Graphs, REST API design",
                          "preparationStrategy": "Practiced core DSA and SQL joins",
                          "overallExperience": "Transparent and fair interview panel.",
                          "adviceForStudents": "Know your projects thoroughly.",
                          "rating": 5,
                          "verified": false
                        }
                        """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.verified").value(true))
            .andExpect(jsonPath("$.authorId").value(userB.getId()))
            .andExpect(jsonPath("$.authorName").value("Student Bob"))
            .andReturn();

        long expId = objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();

        // USER C cannot delete USER B's experience via admin endpoint
        MockHttpSession userCSession = sessionFor(userC);
        mockMvc.perform(delete("/api/admin/experiences/" + expId).session(userCSession).with(csrf()))
            .andExpect(status().isForbidden());

        // ADMIN can delete experience
        MockHttpSession adminSession = sessionFor(adminA);
        mockMvc.perform(delete("/api/admin/experiences/" + expId).session(adminSession).with(csrf()))
            .andExpect(status().isNoContent());
    }

    @Test
    void roleDemotionTakesEffectImmediatelyAndLastAdminIsProtectedAndLogoutInvalidatesSession() throws Exception {
        MockHttpSession adminSession = sessionFor(adminA);

        // Last admin cannot be demoted
        mockMvc.perform(put("/api/admin/users/" + adminA.getId() + "/role").session(adminSession).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"role":"USER"}
                    """))
            .andExpect(status().isConflict());

        // Promote userB to ADMIN so there are 2 admins
        mockMvc.perform(put("/api/admin/users/" + userB.getId() + "/role").session(adminSession).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"role":"ADMIN"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.role").value("ADMIN"));

        // Now demote adminA to USER in DB (simulating role change while adminA session is still active)
        MockHttpSession userBSession = sessionFor(userB);
        mockMvc.perform(put("/api/admin/users/" + adminA.getId() + "/role").session(userBSession).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"role":"USER"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.role").value("USER"));

        // Existing adminSession for adminA is IMMEDIATELY blocked from admin APIs without re-login!
        mockMvc.perform(get("/api/admin/users").session(adminSession))
            .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/companies").session(adminSession).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"BlockedAfterDemotion","industry":"Tech","headquarters":"Pune","description":"Test"}
                    """))
            .andExpect(status().isForbidden());

        // Missing CSRF token on mutating request is rejected
        mockMvc.perform(post("/api/auth/logout").session(userBSession))
            .andExpect(status().isForbidden());

        // Valid logout invalidates session
        mockMvc.perform(post("/api/auth/logout").session(userBSession).with(csrf()))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/auth/me").session(userBSession))
            .andExpect(status().isUnauthorized());
    }

    private static final String DRIVE_BODY = """
        {
          "placementYear": 2026,
          "title": "Campus Recruitment",
          "driveDate": "2026-03-15",
          "roles": [
            {
              "title": "Software Engineer",
              "employmentType": "FULL_TIME",
              "location": "Hyderabad",
              "annualCtcInr": 1200000,
              "annualBaseSalaryInr": 900000,
              "skills": ["Java", "SQL", "Java"],
              "eligibility": {"branches": ["CSE", "ECE"], "minimumCgpa": 7.5, "graduationYear": 2026, "maxActiveBacklogs": 0},
              "rounds": [
                {"name": "Coding Assessment", "roundType": "CODING", "durationMinutes": 90},
                {"name": "Technical Interview", "roundType": "TECHNICAL", "difficulty": "MEDIUM"}
              ],
              "placementRecord": {"appliedCount": 100, "shortlistedCount": 30, "selectedCount": 10}
            },
            {
              "title": "Software Intern",
              "employmentType": "INTERNSHIP",
              "monthlyStipendInr": 25000
            }
          ]
        }
        """;

    @Test
    void placementDriveCrudIsAdminOnlyAndLegacyCompaniesRemainUsable() throws Exception {
        String companyPath = "/api/companies/" + seededCompany.getId();
        String drivePath = companyPath + "/placement-drives";
        MockHttpSession admin = sessionFor(adminA);
        MockHttpSession student = sessionFor(userB);

        mockMvc.perform(get(drivePath)).andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(post(drivePath).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(DRIVE_BODY))
            .andExpect(status().isUnauthorized());
        mockMvc.perform(post(drivePath).session(student).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(DRIVE_BODY))
            .andExpect(status().isForbidden());
        mockMvc.perform(post(drivePath).session(admin)
                .contentType(MediaType.APPLICATION_JSON).content(DRIVE_BODY))
            .andExpect(status().isForbidden());

        MvcResult result = mockMvc.perform(post(drivePath).session(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(DRIVE_BODY))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.roles.length()").value(2))
            .andExpect(jsonPath("$.roles[0].skills.length()").value(2))
            .andExpect(jsonPath("$.roles[0].eligibility.minimumCgpa").value(7.5))
            .andExpect(jsonPath("$.roles[0].rounds[1].roundNumber").value(2))
            .andExpect(jsonPath("$.roles[0].placementRecord.selectedCount").value(10))
            .andReturn();

        long driveId = objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();
        String driveUrl = drivePath + "/" + driveId;
        mockMvc.perform(get(drivePath)).andExpect(status().isOk())
            .andExpect(jsonPath("$[0].id").value(driveId));
        mockMvc.perform(get(driveUrl)).andExpect(status().isOk())
            .andExpect(jsonPath("$.roles[0].annualCtcInr").value(1200000))
            .andExpect(jsonPath("$.roles[1].monthlyStipendInr").value(25000));
        mockMvc.perform(get(companyPath)).andExpect(status().isOk())
            .andExpect(jsonPath("$.jobRoles").value("Software Engineer, Site Reliability Engineer"));

        // A drive ID cannot be used under a different company's URL.
        Company other = new Company();
        other.setName("Other company");
        other.setIndustry("IT");
        other.setHeadquarters("Pune");
        other.setDescription("Other company");
        long otherId = companyRepository.save(other).getId();
        mockMvc.perform(get("/api/companies/" + otherId + "/placement-drives/" + driveId))
            .andExpect(status().isNotFound());

        String replacement = """
            {"placementYear":2027,"title":"Updated drive","roles":[{"title":"Analyst","employmentType":"FULL_TIME"}]}
            """;
        mockMvc.perform(put(driveUrl).session(student).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(replacement))
            .andExpect(status().isForbidden());
        mockMvc.perform(put(driveUrl).session(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(replacement))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.roles.length()").value(1))
            .andExpect(jsonPath("$.roles[0].title").value("Analyst"));
        mockMvc.perform(get(driveUrl)).andExpect(status().isOk())
            .andExpect(jsonPath("$.placementYear").value(2027))
            .andExpect(jsonPath("$.roles[0].rounds.length()").value(0));

        mockMvc.perform(delete(driveUrl).session(student).with(csrf()))
            .andExpect(status().isForbidden());
        mockMvc.perform(delete(driveUrl).session(admin).with(csrf()))
            .andExpect(status().isNoContent());
        mockMvc.perform(get(driveUrl)).andExpect(status().isNotFound());

        // Deleting the original company continues to work when it owns a drive.
        MvcResult second = mockMvc.perform(post(drivePath).session(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(DRIVE_BODY))
            .andExpect(status().isCreated()).andReturn();
        long secondId = objectMapper.readTree(second.getResponse().getContentAsString()).get("id").asLong();
        mockMvc.perform(delete(companyPath).session(admin).with(csrf())).andExpect(status().isNoContent());
        assertThat(placementDriveRepository.existsById(secondId)).isFalse();
    }

    @Test
    void placementValidationAndSupplementalProfilePreserveExistingData() throws Exception {
        String path = "/api/companies/" + seededCompany.getId();
        MockHttpSession admin = sessionFor(adminA);
        String profile = """
            {"foundedYear":2005,"companySize":"1000-5000","careersUrl":"https://example.com/careers"}
            """;
        mockMvc.perform(put(path + "/placement-profile").session(sessionFor(userB)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(profile))
            .andExpect(status().isForbidden());
        mockMvc.perform(put(path + "/placement-profile").session(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(profile))
            .andExpect(status().isOk()).andExpect(jsonPath("$.foundedYear").value(2005));

        // Old company edit requests do not overwrite the supplemental profile.
        mockMvc.perform(put(path).session(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Acme Engineering","industry":"Cloud Software","headquarters":"Bengaluru","description":"Edited"}
                    """))
            .andExpect(status().isOk());
        mockMvc.perform(get(path + "/placement-profile")).andExpect(status().isOk())
            .andExpect(jsonPath("$.careersUrl").value("https://example.com/careers"));

        mockMvc.perform(put(path + "/placement-profile").session(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"careersUrl\":\"javascript:alert(1)\"}"))
            .andExpect(status().isBadRequest());

        String drivePath = path + "/placement-drives";
        for (String invalid : List.of(
                DRIVE_BODY.replace("\"selectedCount\": 10", "\"selectedCount\": 99"),
                DRIVE_BODY.replace("\"annualBaseSalaryInr\": 900000", "\"annualBaseSalaryInr\": 1500000"),
                DRIVE_BODY.replace("\"minimumCgpa\": 7.5", "\"minimumCgpa\": 11"),
                "{\"placementYear\":2026,\"title\":\"Empty\",\"roles\":[]}")) {
            mockMvc.perform(post(drivePath).session(admin).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON).content(invalid))
                .andExpect(status().isBadRequest());
        }
        mockMvc.perform(get(drivePath)).andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void placementSearchMatchesAllFiltersOnOneRoleAndOneDrive() throws Exception {
        String path = "/api/companies/" + seededCompany.getId() + "/placement-drives";
        mockMvc.perform(post(path).session(sessionFor(adminA)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(DRIVE_BODY))
            .andExpect(status().isCreated());
        mockMvc.perform(post(path).session(sessionFor(adminA)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("""
                    {"placementYear":2027,"title":"New Campus Drive","roles":[
                      {"title":"Data Analyst","employmentType":"FULL_TIME","annualCtcInr":500000,
                       "location":"Pune","skills":["Python","SQL"],
                       "eligibility":{"branches":["IT"],"minimumCgpa":8,"maxActiveBacklogs":1,"graduationYear":2027,"minimumPercentage":70}}
                    ]}
                    """))
            .andExpect(status().isCreated());

        String search = "/api/companies/placement-search";
        // Anonymous search, case-insensitive matching and multi-skill AND semantics.
        mockMvc.perform(get(search).param("q", "acme").param("industry", "cloud software")
                .param("placementYear", "2026").param("employmentType", "FULL_TIME")
                .param("minCtc", "1000000").param("maxCtc", "1300000")
                .param("skills", " java , SQL, Java ").param("branch", "cse")
                .param("cgpa", "8").param("backlogs", "0").param("graduationYear", "2026")
                .param("role", " engineer ").param("location", "hyder"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1))
            .andExpect(jsonPath("$.items[0].roleTitle").value("Software Engineer"))
            .andExpect(jsonPath("$.items[0].skills.length()").value(2))
            .andExpect(jsonPath("$.items[0].eligibleBranches.length()").value(2))
            .andExpect(jsonPath("$.items[0].annualCtcInr").value(1200000));

        // An internship elsewhere in the same drive cannot satisfy the full-time role's CTC.
        mockMvc.perform(get(search).param("employmentType", "INTERNSHIP").param("minCtc", "1000000"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        // One drive's year cannot satisfy a different drive's salary or skill.
        mockMvc.perform(get(search).param("placementYear", "2027").param("skills", "Java"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        mockMvc.perform(get(search).param("skills", "Java,Python"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));

        // Unknown criteria are excluded only when that field is filtered.
        mockMvc.perform(get(search).param("employmentType", "INTERNSHIP"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1))
            .andExpect(jsonPath("$.items[0].monthlyStipendInr").value(25000));
        mockMvc.perform(get(search).param("employmentType", "INTERNSHIP").param("cgpa", "10"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        mockMvc.perform(get(search).param("cgpa", "7"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        mockMvc.perform(get(search).param("backlogs", "1").param("percentage", "75"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.items[0].roleTitle").value("Data Analyst"));

        // One row per role regardless of skill/branch count; stable pagination.
        mockMvc.perform(get(search).param("size", "1").param("page", "0"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(3))
            .andExpect(jsonPath("$.totalPages").value(3))
            .andExpect(jsonPath("$.items[0].roleTitle").value("Data Analyst"));
        mockMvc.perform(get(search).param("size", "1").param("page", "1"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.items[0].roleTitle").value("Software Engineer"));
        mockMvc.perform(get(search).param("size", "1").param("page", "3"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.items.length()").value(0));

        // Search punctuation is literal, not SQL syntax or wildcard input.
        mockMvc.perform(get(search).param("q", "%"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        mockMvc.perform(get(search).param("q", "' OR 1=1 --"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void placementSearchRejectsInvalidFiltersAndPreservesLegacyDirectory() throws Exception {
        String search = "/api/companies/placement-search";
        mockMvc.perform(get(search)).andExpect(status().isOk())
            .andExpect(jsonPath("$.totalElements").value(0));
        mockMvc.perform(get("/api/companies").param("q", "Acme"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        mockMvc.perform(get(search).param("minCtc", "900000").param("maxCtc", "100000"))
            .andExpect(status().isBadRequest());
        mockMvc.perform(get(search).param("cgpa", "11")).andExpect(status().isBadRequest());
        mockMvc.perform(get(search).param("backlogs", "-1")).andExpect(status().isBadRequest());
        mockMvc.perform(get(search).param("placementYear", "1800")).andExpect(status().isBadRequest());
        mockMvc.perform(get(search).param("size", "101")).andExpect(status().isBadRequest());
        mockMvc.perform(get(search).param("employmentType", "INVALID")).andExpect(status().isBadRequest());
    }

    @Test
    void placementAnalyticsIsPublicAndReflectsRealPlacementData() throws Exception {
        String analytics = "/api/companies/placement-analytics";
        mockMvc.perform(get(analytics))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.summary.driveCount").value(0))
            .andExpect(jsonPath("$.summary.selectedCount").value(org.hamcrest.Matchers.nullValue()));
        mockMvc.perform(post("/api/companies/" + seededCompany.getId() + "/placement-drives")
                .session(sessionFor(adminA)).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(DRIVE_BODY))
            .andExpect(status().isCreated());

        mockMvc.perform(get(analytics).param("placementYear", "2026"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.placementYear").value(2026))
            .andExpect(jsonPath("$.summary.companyCount").value(1))
            .andExpect(jsonPath("$.summary.driveCount").value(1))
            .andExpect(jsonPath("$.summary.roleCount").value(2))
            .andExpect(jsonPath("$.summary.reportedOutcomeRoles").value(1))
            .andExpect(jsonPath("$.summary.appliedCount").value(100))
            .andExpect(jsonPath("$.summary.selectedCount").value(10))
            .andExpect(jsonPath("$.summary.selectionRatePercent").value(10))
            .andExpect(jsonPath("$.summary.reportedCtcRoles").value(1))
            .andExpect(jsonPath("$.summary.averageCtcInr").value(1200000))
            .andExpect(jsonPath("$.yearlyTrends.length()").value(1))
            .andExpect(jsonPath("$.companies[0].companyName").value("Acme Engineering"))
            .andExpect(jsonPath("$.topSkills.length()").value(2));
        mockMvc.perform(get(analytics).param("placementYear", "2027").session(sessionFor(userB)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.summary.roleCount").value(0))
            .andExpect(jsonPath("$.summary.selectedCount").value(org.hamcrest.Matchers.nullValue()))
            .andExpect(jsonPath("$.yearlyTrends.length()").value(1));
        mockMvc.perform(get(analytics).param("placementYear", "1899"))
            .andExpect(status().isBadRequest());
        mockMvc.perform(get(analytics).param("placementYear", "invalid"))
            .andExpect(status().isBadRequest());
    }
    @Test
    void companyLogosArePublicToReadAndAdminOnlyToChange() throws Exception {
        String path = "/api/companies/" + seededCompany.getId();
        seededCompany.setLogoUrl("https://example.com/legacy.png");
        companyRepository.save(seededCompany);
        MockHttpSession admin = sessionFor(adminA);
        MockHttpSession student = sessionFor(userB);
        byte[] webp = Base64.getDecoder().decode(
            "UklGRjoAAABXRUJQVlA4IC4AAACQAQCdASoCAAIAAUAmJaACdLoAA5gA/vtV4/+lwf/S4P/pcH/pcH8bss4bpAAA");
        var file = new MockMultipartFile("file", "logo.webp", "image/webp", webp);
        mockMvc.perform(get(path + "/logo")).andExpect(status().isNotFound());
        mockMvc.perform(get(path)).andExpect(jsonPath("$.hasUploadedLogo").value(false));

        mockMvc.perform(multipart(HttpMethod.PUT, path + "/logo").file(file).with(csrf()))
            .andExpect(status().isUnauthorized());
        mockMvc.perform(multipart(HttpMethod.PUT, path + "/logo").file(file).session(student).with(csrf()))
            .andExpect(status().isForbidden());
        mockMvc.perform(multipart(HttpMethod.PUT, path + "/logo").file(file).session(admin))
            .andExpect(status().isForbidden());
        mockMvc.perform(multipart(HttpMethod.PUT, path + "/logo").file(
                new MockMultipartFile("file", "fake.png", "image/png", "not an image".getBytes()))
                .session(admin).with(csrf()))
            .andExpect(status().isBadRequest());

        mockMvc.perform(multipart(HttpMethod.PUT, path + "/logo").file(file).session(admin).with(csrf()))
            .andExpect(status().isNoContent());
        mockMvc.perform(get(path + "/logo"))
            .andExpect(status().isOk()).andExpect(content().contentType(MediaType.IMAGE_PNG));
        mockMvc.perform(get(path)).andExpect(jsonPath("$.hasUploadedLogo").value(true))
            .andExpect(jsonPath("$.logoUrl").value("https://example.com/legacy.png"));
        mockMvc.perform(get("/api/companies")).andExpect(jsonPath("$[0].hasUploadedLogo").value(true));

        // Replacement is idempotent and does not create duplicate logo records.
        mockMvc.perform(multipart(HttpMethod.PUT, path + "/logo").file(file).session(admin).with(csrf()))
            .andExpect(status().isNoContent());
        mockMvc.perform(delete(path + "/logo").session(student).with(csrf())).andExpect(status().isForbidden());
        mockMvc.perform(delete(path + "/logo").session(admin).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(delete(path + "/logo").session(admin).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get(path + "/logo")).andExpect(status().isNotFound());
        mockMvc.perform(get(path)).andExpect(jsonPath("$.hasUploadedLogo").value(false))
            .andExpect(jsonPath("$.logoUrl").value("https://example.com/legacy.png"));

        mockMvc.perform(multipart(HttpMethod.PUT, path + "/logo").file(file).session(admin).with(csrf()))
            .andExpect(status().isNoContent());
        mockMvc.perform(delete(path).session(admin).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get(path + "/logo")).andExpect(status().isNotFound());
    }

    @Test
    void studentPersonalizationIsPrivateAndRequiresCsrf() throws Exception {
        String path = "/api/student";
        var student = sessionFor(userB);
        var other = sessionFor(userC);
        var admin = sessionFor(adminA);
        String profile = """
            {"branch":"CSE","graduationYear":2026,"cgpa":8.5,"activeBacklogs":0,"skills":["Java","java","React"]}
            """;
        mockMvc.perform(get(path + "/profile")).andExpect(status().isUnauthorized());
        mockMvc.perform(get(path + "/recommendations")).andExpect(status().isUnauthorized());
        mockMvc.perform(get(path + "/saved-companies")).andExpect(status().isUnauthorized());
        mockMvc.perform(put(path + "/profile").session(student).contentType(MediaType.APPLICATION_JSON).content(profile))
            .andExpect(status().isForbidden());
        mockMvc.perform(put(path + "/profile").session(student).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(profile))
            .andExpect(status().isOk()).andExpect(jsonPath("$.cgpa").value(8.5)).andExpect(jsonPath("$.skills.length()").value(2));
        mockMvc.perform(get(path + "/profile").session(other)).andExpect(status().isOk())
            .andExpect(jsonPath("$.skills.length()").value(0)).andExpect(jsonPath("$.cgpa").isEmpty());
        mockMvc.perform(get(path + "/profile").session(admin)).andExpect(status().isOk())
            .andExpect(jsonPath("$.skills.length()").value(0));

        String saved = path + "/saved-companies/" + seededCompany.getId();
        mockMvc.perform(put(saved).session(student)).andExpect(status().isForbidden());
        mockMvc.perform(put(saved).session(student).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(put(saved).session(student).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get(path + "/saved-companies").session(student)).andExpect(jsonPath("$.length()").value(1));
        mockMvc.perform(get(saved).session(other)).andExpect(jsonPath("$.saved").value(false));
        mockMvc.perform(delete(saved).session(other).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get(saved).session(student)).andExpect(jsonPath("$.saved").value(true));

        mockMvc.perform(post("/api/companies/" + seededCompany.getId() + "/placement-drives").session(admin).with(csrf())
            .contentType(MediaType.APPLICATION_JSON).content(DRIVE_BODY)).andExpect(status().isCreated());
        mockMvc.perform(get(path + "/recommendations?placementYear=2026").session(student))
            .andExpect(status().isOk()).andExpect(jsonPath("$.meetsCriteriaCount").value(1))
            .andExpect(jsonPath("$.items[0].eligibilityStatus").value("MEETS_LISTED_CRITERIA"))
            .andExpect(jsonPath("$.items[0].skillMatchPercent").value(50));
        mockMvc.perform(get(path + "/recommendations?placementYear=2026").session(other))
            .andExpect(status().isOk()).andExpect(jsonPath("$.meetsCriteriaCount").value(0))
            .andExpect(jsonPath("$.reviewRequiredCount").value(2));
        mockMvc.perform(delete(path + "/profile").session(student).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get(path + "/profile").session(student)).andExpect(jsonPath("$.skills.length()").value(0));
        mockMvc.perform(get(saved).session(student)).andExpect(jsonPath("$.saved").value(true));
        mockMvc.perform(delete("/api/companies/" + seededCompany.getId()).session(admin).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get(path + "/saved-companies").session(student)).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void upcomingDriveCalendarAndNotificationsAreAccurateAndPrivate() throws Exception {
        var today = com.comcon.service.PlacementDates.today();
        var scheduled = today.plusDays(3);
        var changed = today.plusDays(5);
        var student = sessionFor(userB);
        var other = sessionFor(userC);
        var admin = sessionFor(adminA);
        String companyPath = "/api/companies/" + seededCompany.getId();
        String drivePath = companyPath + "/placement-drives";
        String inbox = "/api/student/notifications";

        mockMvc.perform(get(inbox)).andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/student/saved-companies/" + seededCompany.getId()).session(student).with(csrf()))
            .andExpect(status().isNoContent());
        String future = DRIVE_BODY.replace("2026-03-15", scheduled.toString());
        var create = mockMvc.perform(post(drivePath).session(admin).with(csrf())
            .contentType(MediaType.APPLICATION_JSON).content(future)).andExpect(status().isCreated()).andReturn();
        long driveId = objectMapper.readTree(create.getResponse().getContentAsString()).get("id").asLong();
        String url = drivePath + "/" + driveId;

        mockMvc.perform(get("/api/companies/upcoming-drives?from=" + today + "&to=" + changed))
            .andExpect(status().isOk()).andExpect(jsonPath("$.items[0].id").value(driveId))
            .andExpect(jsonPath("$.totalElements").value(1));
        mockMvc.perform(get(inbox).session(student)).andExpect(status().isOk())
            .andExpect(jsonPath("$.unreadCount").value(1)).andExpect(jsonPath("$.items[0].eventType").value("SCHEDULED"));
        var feed = mockMvc.perform(get(inbox).session(student)).andReturn();
        long eventId = objectMapper.readTree(feed.getResponse().getContentAsString()).get("items").get(0).get("id").asLong();
        mockMvc.perform(get(inbox).session(other)).andExpect(jsonPath("$.unreadCount").value(0));
        mockMvc.perform(put(inbox + "/" + eventId + "/read").session(other).with(csrf())).andExpect(status().isNotFound());
        mockMvc.perform(put(inbox + "/" + eventId + "/read").session(student)).andExpect(status().isForbidden());
        mockMvc.perform(put(inbox + "/" + eventId + "/read").session(student).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get(inbox + "/unread-count").session(student)).andExpect(jsonPath("$.unreadCount").value(0));

        // Same-date saves do not generate duplicate alerts.
        mockMvc.perform(put(url).session(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(future))
            .andExpect(status().isOk());
        mockMvc.perform(get(inbox).session(student)).andExpect(jsonPath("$.totalElements").value(1));
        mockMvc.perform(put(url).session(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
            .content(future.replace(scheduled.toString(),changed.toString()))).andExpect(status().isOk());
        mockMvc.perform(get(inbox).session(student)).andExpect(jsonPath("$.unreadCount").value(1))
            .andExpect(jsonPath("$.items[0].eventType").value("RESCHEDULED"));
        mockMvc.perform(get("/api/companies/upcoming-drives?from=" + today + "&to=" + changed))
            .andExpect(jsonPath("$.items[0].driveDate").value(changed.toString()));
        mockMvc.perform(delete(url).session(admin).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get(inbox).session(student)).andExpect(jsonPath("$.items[0].eventType").value("CANCELLED"));
        mockMvc.perform(get("/api/companies/upcoming-drives?from=" + today + "&to=" + changed))
            .andExpect(jsonPath("$.totalElements").value(0));
        mockMvc.perform(put(inbox + "/read-all").session(student).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get(inbox + "?unreadOnly=true").session(student)).andExpect(jsonPath("$.items.length()").value(0));
    }

}
