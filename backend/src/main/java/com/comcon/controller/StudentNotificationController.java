package com.comcon.controller;

import com.comcon.dto.StudentNotificationResponse;
import com.comcon.service.PlacementNotificationService;
import com.comcon.service.UserService;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/student/notifications")
@PreAuthorize("isAuthenticated()")
public class StudentNotificationController {
    private final UserService users;
    private final PlacementNotificationService notices;
    public StudentNotificationController(UserService users, PlacementNotificationService notices) {
        this.users=users; this.notices=notices;
    }
    private Long owner(Authentication auth) { return users.resolveAuthenticatedUser(auth).getId(); }

    @GetMapping
    public ResponseEntity<StudentNotificationResponse> list(Authentication auth,
        @RequestParam(defaultValue="false") boolean unreadOnly,
        @RequestParam(defaultValue="0") int page, @RequestParam(defaultValue="12") int size) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(notices.list(owner(auth),unreadOnly,page,size));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String,Long>> count(Authentication auth) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(Map.of("unreadCount",notices.unreadCount(owner(auth))));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> read(Authentication auth, @PathVariable Long id) {
        notices.markRead(owner(auth),id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/read-all")
    public ResponseEntity<Void> readAll(Authentication auth) {
        notices.markAllRead(owner(auth));
        return ResponseEntity.noContent().build();
    }
}
