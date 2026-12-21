package com.comcon;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
import com.comcon.repo.UserRepository;
import com.comcon.service.CustomOidcUserService;
import java.time.Instant;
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
    private CustomOidcUserService customOidcUserService;

    @Autowired
    private ObjectMapper objectMapper;

    private User adminA;
    private User userB;
    private User userC;
    private Company seededCompany;

    @BeforeEach
    void setUp() {
        alumniExperienceRepository.deleteAll();
        companyRepository.deleteAll();
        userRepository.deleteAll();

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
}
