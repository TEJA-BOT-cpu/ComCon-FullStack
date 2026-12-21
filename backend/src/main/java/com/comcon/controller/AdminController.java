package com.comcon.controller;

import com.comcon.dto.AdminDashboardStatsResponse;
import com.comcon.dto.AdminUserResponse;
import com.comcon.dto.AlumniExperienceResponse;
import com.comcon.dto.UpdateUserRoleRequest;
import com.comcon.service.AdminStatsService;
import com.comcon.service.AlumniExperienceService;
import com.comcon.service.UserService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminStatsService adminStatsService;
    private final UserService userService;
    private final AlumniExperienceService alumniExperienceService;

    public AdminController(
        AdminStatsService adminStatsService,
        UserService userService,
        AlumniExperienceService alumniExperienceService
    ) {
        this.adminStatsService = adminStatsService;
        this.userService = userService;
        this.alumniExperienceService = alumniExperienceService;
    }

    @GetMapping("/stats")
    public ResponseEntity<AdminDashboardStatsResponse> getStats() {
        return ResponseEntity.ok(adminStatsService.getDashboardStats());
    }

    @GetMapping("/users")
    public ResponseEntity<List<AdminUserResponse>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @PutMapping("/users/{userId}/role")
    public ResponseEntity<AdminUserResponse> updateUserRole(
        @PathVariable Long userId,
        @Valid @RequestBody UpdateUserRoleRequest request
    ) {
        return ResponseEntity.ok(userService.updateUserRole(userId, request));
    }

    @GetMapping("/experiences")
    public ResponseEntity<List<AlumniExperienceResponse>> getAllExperiences() {
        return ResponseEntity.ok(alumniExperienceService.getAllExperiencesForAdmin());
    }

    @DeleteMapping("/experiences/{experienceId}")
    public ResponseEntity<Void> deleteExperience(@PathVariable Long experienceId) {
        alumniExperienceService.deleteExperience(experienceId);
        return ResponseEntity.noContent().build();
    }
}
