package com.comcon.config;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class DeploymentSettingsTests {
    private void validate(String origin, boolean secure) {
        DeploymentSettings.validate(origin, secure, "test-client", "test-secret",
            "long-test-password-12345", origin + "/login/oauth2/code/google");
    }

    @Test void allowsLocalPreviewAndSecurePublicOrigin() {
        assertDoesNotThrow(() -> validate("http://localhost:8080", false));
        assertDoesNotThrow(() -> validate("https://comcon.example.org", true));
    }

    @Test void refusesNonLoopbackHttpAndInsecureCookies() {
        assertThrows(IllegalStateException.class, () -> validate("http://comcon.example.org", false));
        assertThrows(IllegalStateException.class, () -> validate("https://comcon.example.org", false));
        assertThrows(IllegalStateException.class, () -> validate("http://localhost:8080", true));
    }

    @Test void refusesMalformedOriginsAndPaths() {
        assertThrows(IllegalStateException.class, () -> validate("https://comcon.example.org/", true));
        assertThrows(IllegalStateException.class, () -> validate("https://user@comcon.example.org", true));
        assertThrows(IllegalStateException.class, () -> validate("https://comcon.example.org?x=1", true));
    }

    @Test void refusesPlaceholderCredentialsAndWeakDatabasePassword() {
        assertThrows(IllegalStateException.class, () -> DeploymentSettings.validate("https://comcon.example.org", true,
            "placeholder-client-id", "test-secret", "long-test-password-12345", "https://comcon.example.org/login/oauth2/code/google"));
        assertThrows(IllegalStateException.class, () -> DeploymentSettings.validate("https://comcon.example.org", true,
            "test-client", "test-secret", "short", "https://comcon.example.org/login/oauth2/code/google"));
    }

    @Test void refusesMismatchedCallback() {
        assertThrows(IllegalStateException.class, () -> DeploymentSettings.validate("https://comcon.example.org", true,
            "test-client", "test-secret", "long-test-password-12345", "https://different.example.org/login/oauth2/code/google"));
    }
}
