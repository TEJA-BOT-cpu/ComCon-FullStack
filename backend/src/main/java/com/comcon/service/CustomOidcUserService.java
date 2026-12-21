package com.comcon.service;

import com.comcon.config.ComConUserPrincipal;
import com.comcon.entity.Role;
import com.comcon.entity.User;
import com.comcon.repo.UserRepository;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Handles Google OIDC authentication, email verification enforcement,
 * email normalization, duplicate prevention, and existing role preservation.
 */
@Service
public class CustomOidcUserService extends OidcUserService {

    private final UserRepository userRepository;

    public CustomOidcUserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public OidcUser loadUser(OidcUserRequest userRequest) throws OAuth2AuthenticationException {
        OidcUser oidcUser = super.loadUser(userRequest);
        return processOidcUser(oidcUser);
    }

    /**
     * Exposed package/publicly for deterministic testing without external Google network calls.
     */
    @Transactional
    public ComConUserPrincipal processOidcUser(OidcUser oidcUser) {
        if (!Boolean.TRUE.equals(oidcUser.getEmailVerified())) {
            throw new OAuth2AuthenticationException(
                new OAuth2Error("email_not_verified", "Your Google email address must be verified to sign in.", null)
            );
        }

        String rawEmail = oidcUser.getEmail();
        if (rawEmail == null || rawEmail.isBlank()) {
            throw new OAuth2AuthenticationException(
                new OAuth2Error("email_missing", "Google account did not provide an email address.", null)
            );
        }

        String normalizedEmail = rawEmail.trim().toLowerCase(Locale.ROOT);
        String name = oidcUser.getFullName();
        if (name == null || name.isBlank()) {
            name = oidcUser.getGivenName();
        }
        if (name == null || name.isBlank()) {
            name = normalizedEmail.substring(0, normalizedEmail.indexOf('@'));
        }
        name = name.trim();
        if (name.length() > 150) {
            name = name.substring(0, 150);
        }

        String picture = oidcUser.getPicture();
        if (picture != null && picture.length() > 1024) {
            picture = picture.substring(0, 1024);
        }

        String subject = oidcUser.getSubject();

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail).orElse(null);
        if (user != null) {
            // Preserve existing role on subsequent logins; never overwrite or auto-promote
            user.setName(name);
            user.setProfileImage(picture);
            if (subject != null && !subject.isBlank()) {
                user.setGoogleSub(subject);
            }
            user = userRepository.save(user);
        } else {
            User newUser = new User();
            newUser.setEmail(normalizedEmail);
            newUser.setName(name);
            newUser.setProfileImage(picture);
            newUser.setGoogleSub(subject);
            // Default all newly registered users strictly to USER
            newUser.setRole(Role.USER);
            try {
                user = userRepository.save(newUser);
            } catch (DataIntegrityViolationException ex) {
                user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                    .orElseThrow(() -> ex);
            }
        }

        return new ComConUserPrincipal(user, oidcUser);
    }
}
