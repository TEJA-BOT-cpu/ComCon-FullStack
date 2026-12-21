package com.comcon.config;

import com.comcon.entity.User;
import com.comcon.repo.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.web.authentication.preauth.PreAuthenticatedAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Refreshes the authenticated user's authorities from PostgreSQL on every request
 * so that administrative role changes take effect immediately without requiring re-login.
 */
@Component
public class DatabaseRoleRefreshFilter extends OncePerRequestFilter {

    private final UserRepository userRepository;

    public DatabaseRoleRefreshFilter(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {
        Authentication currentAuth = SecurityContextHolder.getContext().getAuthentication();

        if (currentAuth != null
            && currentAuth.isAuthenticated()
            && !(currentAuth instanceof AnonymousAuthenticationToken)) {

            Object principal = currentAuth.getPrincipal();
            if (principal instanceof ComConUserPrincipal comConPrincipal) {
                Optional<User> dbUserOpt = userRepository.findById(comConPrincipal.getUserId());
                if (dbUserOpt.isEmpty()) {
                    SecurityContextHolder.clearContext();
                    HttpSession session = request.getSession(false);
                    if (session != null) {
                        session.invalidate();
                    }
                } else {
                    User dbUser = dbUserOpt.get();
                    String expectedAuthority = "ROLE_" + dbUser.getRole().name();
                    boolean roleMatches = comConPrincipal.getRole() == dbUser.getRole()
                        && currentAuth.getAuthorities().stream()
                            .anyMatch(a -> expectedAuthority.equals(a.getAuthority()));

                    if (!roleMatches) {
                        ComConUserPrincipal updatedPrincipal = new ComConUserPrincipal(dbUser, comConPrincipal);
                        Authentication refreshedAuth;
                        if (currentAuth instanceof OAuth2AuthenticationToken oauthToken) {
                            refreshedAuth = new OAuth2AuthenticationToken(
                                updatedPrincipal,
                                updatedPrincipal.getAuthorities(),
                                oauthToken.getAuthorizedClientRegistrationId()
                            );
                        } else {
                            refreshedAuth = new PreAuthenticatedAuthenticationToken(
                                updatedPrincipal,
                                currentAuth.getCredentials(),
                                List.of(new SimpleGrantedAuthority(expectedAuthority))
                            );
                        }
                        SecurityContextHolder.getContext().setAuthentication(refreshedAuth);
                        HttpSession session = request.getSession(false);
                        if (session != null) {
                            session.setAttribute("SPRING_SECURITY_CONTEXT", SecurityContextHolder.getContext());
                        }
                    }
                }
            }
        }

        filterChain.doFilter(request, response);
    }
}
