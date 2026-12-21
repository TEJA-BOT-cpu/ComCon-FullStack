package com.comcon.config;

import com.comcon.dto.ApiError;
import com.comcon.service.CustomOidcUserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.function.Supplier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.context.SecurityContextHolderFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.CsrfTokenRequestHandler;
import org.springframework.security.web.csrf.XorCsrfTokenRequestAttributeHandler;
import org.springframework.util.StringUtils;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import tools.jackson.databind.ObjectMapper;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final CustomOidcUserService customOidcUserService;
    private final DatabaseRoleRefreshFilter databaseRoleRefreshFilter;
    private final AppProperties appProperties;
    private final ObjectMapper objectMapper;

    public SecurityConfig(
        CustomOidcUserService customOidcUserService,
        DatabaseRoleRefreshFilter databaseRoleRefreshFilter,
        AppProperties appProperties,
        ObjectMapper objectMapper
    ) {
        this.customOidcUserService = customOidcUserService;
        this.databaseRoleRefreshFilter = databaseRoleRefreshFilter;
        this.appProperties = appProperties;
        this.objectMapper = objectMapper;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) {
        CookieCsrfTokenRepository csrfTokenRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfTokenRepository.setCookiePath("/");

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf
                .csrfTokenRepository(csrfTokenRepository)
                .csrfTokenRequestHandler(new SpaCsrfTokenRequestHandler())
            )
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
            )
            .authorizeHttpRequests(auth -> auth
                // Public health and CSRF bootstrap
                .requestMatchers(HttpMethod.GET, "/api/health", "/api/auth/csrf").permitAll()
                // Auth status and logout
                .requestMatchers(HttpMethod.GET, "/api/auth/me").authenticated()
                .requestMatchers(HttpMethod.POST, "/api/auth/logout").permitAll()
                // OAuth2 login flow endpoints
                .requestMatchers("/oauth2/**", "/login/oauth2/**").permitAll()
                // Public read-only company and alumni experience browsing
                .requestMatchers(HttpMethod.GET, "/api/companies", "/api/companies/**", "/api/industries").permitAll()
                // Company creation, modification, deletion restricted strictly to ADMIN
                .requestMatchers(HttpMethod.POST, "/api/companies", "/api/companies/*/placement-drives").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/companies/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/companies/**").hasRole("ADMIN")
                // Authenticated users can submit alumni experiences and view their own submissions
                .requestMatchers(HttpMethod.POST, "/api/companies/*/experiences").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/experiences/mine").authenticated()
                // Private student features are scoped to the authenticated account.
                .requestMatchers("/api/student/**").authenticated()
                // All admin endpoints strictly require ADMIN role
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                // Deny everything else by default
                .anyRequest().authenticated()
            )
            .oauth2Login(oauth2 -> oauth2
                .userInfoEndpoint(userInfo -> userInfo.oidcUserService(customOidcUserService))
                .successHandler(oauthSuccessHandler())
                .failureHandler(oauthFailureHandler())
            )
            .exceptionHandling(exceptions -> exceptions
                .authenticationEntryPoint((request, response, authException) ->
                    writeJsonError(response, request, 401, "Unauthorized", "Authentication is required to access this resource.")
                )
                .accessDeniedHandler((request, response, accessDeniedException) ->
                    writeJsonError(response, request, 403, "Forbidden", "You do not have permission to perform this action.")
                )
            )
            .addFilterAfter(databaseRoleRefreshFilter, SecurityContextHolderFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(appProperties.getCors().getAllowedOrigins());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Content-Type", "X-XSRF-TOKEN", "X-Requested-With", "Accept"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    private AuthenticationSuccessHandler oauthSuccessHandler() {
        return (request, response, authentication) -> {
            String target = appProperties.getFrontendUrl().replaceAll("/+$", "") + "/?auth=success";
            response.sendRedirect(target);
        };
    }

    private AuthenticationFailureHandler oauthFailureHandler() {
        return (request, response, exception) -> {
            String target = appProperties.getFrontendUrl().replaceAll("/+$", "") + "/?auth=error";
            response.sendRedirect(target);
        };
    }

    private void writeJsonError(
        HttpServletResponse response,
        HttpServletRequest request,
        int status,
        String error,
        String message
    ) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        ApiError payload = new ApiError(status, error, message, request.getRequestURI());
        objectMapper.writeValue(response.getOutputStream(), payload);
    }

    /**
     * Spring Security SPA CSRF handler supporting both header tokens (X-XSRF-TOKEN)
     * and BREACH-protected parameter tokens.
     */
    static final class SpaCsrfTokenRequestHandler implements CsrfTokenRequestHandler {
        private final CsrfTokenRequestHandler plain = new CsrfTokenRequestAttributeHandler();
        private final CsrfTokenRequestHandler xor = new XorCsrfTokenRequestAttributeHandler();

        @Override
        public void handle(HttpServletRequest request, HttpServletResponse response, Supplier<CsrfToken> csrfToken) {
            this.xor.handle(request, response, csrfToken);
            csrfToken.get();
        }

        @Override
        public String resolveCsrfTokenValue(HttpServletRequest request, CsrfToken csrfToken) {
            String headerValue = request.getHeader(csrfToken.getHeaderName());
            return (StringUtils.hasText(headerValue) ? this.plain : this.xor).resolveCsrfTokenValue(request, csrfToken);
        }
    }
}
