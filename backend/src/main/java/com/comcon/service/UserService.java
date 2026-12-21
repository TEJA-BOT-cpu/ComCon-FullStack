package com.comcon.service;

import com.comcon.config.ComConUserPrincipal;
import com.comcon.dto.AdminUserResponse;
import com.comcon.dto.UpdateUserRoleRequest;
import com.comcon.dto.UserResponse;
import com.comcon.entity.Role;
import com.comcon.entity.User;
import com.comcon.exception.BadRequestException;
import com.comcon.exception.ConflictException;
import com.comcon.exception.ResourceNotFoundException;
import com.comcon.repo.UserRepository;
import java.util.List;
import java.util.Locale;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public User resolveAuthenticatedUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new AccessDeniedException("Authentication is required.");
        }
        Object principal = authentication.getPrincipal();
        if (principal instanceof ComConUserPrincipal comConPrincipal) {
            return userRepository.findById(comConPrincipal.getUserId())
                .orElseThrow(() -> new AccessDeniedException("Authenticated user account no longer exists."));
        }
        if (principal instanceof UserDetails userDetails) {
            String email = userDetails.getUsername().trim().toLowerCase(Locale.ROOT);
            return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AccessDeniedException("Authenticated user account not found."));
        }
        String name = authentication.getName();
        if (name != null && !name.isBlank()) {
            return userRepository.findByEmailIgnoreCase(name.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new AccessDeniedException("Authenticated user account not found."));
        }
        throw new AccessDeniedException("Unable to resolve authenticated user.");
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUserProfile(Authentication authentication) {
        return UserResponse.from(resolveAuthenticatedUser(authentication));
    }

    @Transactional(readOnly = true)
    public List<AdminUserResponse> getAllUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc().stream()
            .map(AdminUserResponse::from)
            .toList();
    }

    @Transactional
    public AdminUserResponse updateUserRole(Long userId, UpdateUserRoleRequest request) {
        Role targetRole;
        try {
            targetRole = Role.valueOf(request.role().trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid role. Allowed values are USER or ADMIN.");
        }

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        if (user.getRole() == Role.ADMIN && targetRole == Role.USER) {
            long adminCount = userRepository.countByRole(Role.ADMIN);
            if (adminCount <= 1) {
                throw new ConflictException("Cannot demote the last remaining administrator.");
            }
        }

        user.setRole(targetRole);
        User saved = userRepository.save(user);
        return AdminUserResponse.from(saved);
    }
}
