package com.comcon.dto;

import com.comcon.entity.Role;
import com.comcon.entity.User;
import java.time.Instant;

public record AdminUserResponse(
    Long id,
    String name,
    String email,
    String profileImage,
    Role role,
    Instant createdAt,
    Instant updatedAt
) {
    public static AdminUserResponse from(User user) {
        return new AdminUserResponse(
            user.getId(),
            user.getName(),
            user.getEmail(),
            user.getProfileImage(),
            user.getRole(),
            user.getCreatedAt(),
            user.getUpdatedAt()
        );
    }
}
