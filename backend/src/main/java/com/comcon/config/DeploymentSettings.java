package com.comcon.config;

import java.net.URI;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Reject unsafe origin/cookie combinations in the container deployment profile.
 * Normal development and test profiles keep their existing configuration.
 */
@Component
@Profile("deployment")
public final class DeploymentSettings {
    public DeploymentSettings(
            @Value("${app.frontend-url}") String origin,
            @Value("${server.servlet.session.cookie.secure}") boolean secureCookie,
            @Value("${spring.security.oauth2.client.registration.google.client-id}") String clientId,
            @Value("${spring.security.oauth2.client.registration.google.client-secret}") String clientSecret,
            @Value("${spring.datasource.password}") String databasePassword,
            @Value("${spring.security.oauth2.client.registration.google.redirect-uri}") String callback) {
        validate(origin, secureCookie, clientId, clientSecret, databasePassword, callback);
    }

    static void validate(String origin, boolean secureCookie, String clientId, String clientSecret,
                         String databasePassword, String callback) {
        URI uri;
        try {
            uri = URI.create(origin);
        } catch (IllegalArgumentException ex) {
            throw new IllegalStateException("PUBLIC_ORIGIN must be a valid HTTP(S) origin");
        }
        if (uri.getHost() == null || uri.getRawUserInfo() != null || !uri.getRawPath().isEmpty()
                || uri.getRawQuery() != null || uri.getRawFragment() != null) {
            throw new IllegalStateException("PUBLIC_ORIGIN must contain only scheme, hostname and optional port, without trailing slash");
        }
        boolean https = "https".equals(uri.getScheme());
        boolean loopback = "localhost".equalsIgnoreCase(uri.getHost()) || "127.0.0.1".equals(uri.getHost());
        if (!https && !("http".equals(uri.getScheme()) && loopback)) {
            throw new IllegalStateException("Public deployment requires HTTPS; HTTP is only allowed for loopback preview");
        }
        if (https != secureCookie) {
            throw new IllegalStateException("SESSION_COOKIE_SECURE must be true for HTTPS and false for HTTP loopback");
        }
        if (clientId.isBlank() || clientSecret.isBlank() || clientId.startsWith("placeholder")
                || clientSecret.startsWith("placeholder") || clientId.startsWith("your-google")
                || clientSecret.startsWith("your-google")) {
            throw new IllegalStateException("Configure real Google OAuth credentials in .env.deploy");
        }
        if (databasePassword.length() < 20 || databasePassword.startsWith("replace_with")) {
            throw new IllegalStateException("Deployment database password must be at least 20 characters");
        }
        if (!callback.equals(origin + "/login/oauth2/code/google")) {
            throw new IllegalStateException("Google OAuth callback must match PUBLIC_ORIGIN");
        }
    }
}
