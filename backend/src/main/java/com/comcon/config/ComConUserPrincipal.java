package com.comcon.config;

import com.comcon.entity.Role;
import com.comcon.entity.User;
import java.io.Serial;
import java.io.Serializable;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

/**
 * Authenticated principal stored in the HTTP session.
 */
public class ComConUserPrincipal implements OidcUser, Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private final Long userId;
    private final String email;
    private final String fullName;
    private final Role role;
    private final Map<String, Object> attributes;
    private final OidcIdToken idToken;
    private final OidcUserInfo userInfo;

    public ComConUserPrincipal(User user, OidcUser oidcUser) {
        this.userId = user.getId();
        this.email = user.getEmail();
        this.fullName = user.getName();
        this.role = user.getRole();
        this.attributes = oidcUser != null ? oidcUser.getAttributes() : Map.of("email", user.getEmail(), "name", user.getName());
        this.idToken = oidcUser != null ? oidcUser.getIdToken() : null;
        this.userInfo = oidcUser != null ? oidcUser.getUserInfo() : null;
    }

    public ComConUserPrincipal(User user, ComConUserPrincipal existing) {
        this.userId = user.getId();
        this.email = user.getEmail();
        this.fullName = user.getName();
        this.role = user.getRole();
        this.attributes = existing.attributes;
        this.idToken = existing.idToken;
        this.userInfo = existing.userInfo;
    }

    public Long getUserId() {
        return userId;
    }

    @Override
    public String getEmail() {
        return email;
    }

    public Role getRole() {
        return role;
    }

    @Override
    public Map<String, Object> getClaims() {
        return attributes;
    }

    @Override
    public OidcUserInfo getUserInfo() {
        return userInfo;
    }

    @Override
    public OidcIdToken getIdToken() {
        return idToken;
    }

    @Override
    public Map<String, Object> getAttributes() {
        return attributes;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getName() {
        return email;
    }

    public String getDisplayName() {
        return fullName;
    }
}
