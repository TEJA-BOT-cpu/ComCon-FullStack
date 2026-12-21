package com.comcon.dto;

import com.comcon.entity.Role;
import com.comcon.entity.User;

public record UserResponse(
    Long id,
    String name,
    String email,
    String profileImage,
    Role role
) {
    public static UserResponse from(User user) {
        return new UserResponse(
            user.getId(),
            user.getName(),
            user.getEmail(),
            user.getProfileImage(),
            user.getRole()
        );
    }
}
