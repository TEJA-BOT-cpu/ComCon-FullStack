package com.comcon.controller;

import com.comcon.dto.SavedCompanyResponse;
import com.comcon.dto.StudentProfile;
import com.comcon.dto.StudentRecommendationsResponse;
import com.comcon.service.StudentPersonalizationService;
import com.comcon.service.StudentRecommendationsService;
import com.comcon.service.UserService;
import java.util.List;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/student")
@PreAuthorize("isAuthenticated()")
public class StudentPersonalizationController {
    private final UserService users;
    private final StudentPersonalizationService students;
    private final StudentRecommendationsService recommendations;

    public StudentPersonalizationController(UserService users, StudentPersonalizationService students, StudentRecommendationsService recommendations) {
        this.users = users; this.students = students; this.recommendations = recommendations;
    }

    private Long owner(Authentication auth) {
        return users.resolveAuthenticatedUser(auth).getId();
    }

    private static <T> ResponseEntity<T> privateResponse(T data) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(data);
    }

    @GetMapping("/profile")
    public ResponseEntity<StudentProfile> profile(Authentication auth) {
        return privateResponse(students.getProfile(owner(auth)));
    }

    @PutMapping("/profile")
    public ResponseEntity<StudentProfile> updateProfile(Authentication auth, @RequestBody StudentProfile body) {
        return privateResponse(students.saveProfile(owner(auth), body));
    }

    @DeleteMapping("/profile")
    public ResponseEntity<Void> clearProfile(Authentication auth) {
        students.clearProfile(owner(auth));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/saved-companies")
    public ResponseEntity<List<SavedCompanyResponse>> saved(Authentication auth) {
        return privateResponse(students.savedCompanies(owner(auth)));
    }

    @GetMapping("/saved-companies/{id}")
    public ResponseEntity<Map<String, Boolean>> savedStatus(Authentication auth, @PathVariable Long id) {
        return privateResponse(Map.of("saved", students.isSaved(owner(auth), id)));
    }

    @PutMapping("/saved-companies/{id}")
    public ResponseEntity<Void> save(Authentication auth, @PathVariable Long id) {
        students.saveCompany(owner(auth), id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/saved-companies/{id}")
    public ResponseEntity<Void> remove(Authentication auth, @PathVariable Long id) {
        students.removeCompany(owner(auth), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/recommendations")
    public ResponseEntity<StudentRecommendationsResponse> recommendations(Authentication auth,
        @RequestParam(required = false) Integer placementYear, @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "12") int size) {
        return privateResponse(recommendations.recommend(owner(auth), placementYear, page, size));
    }
}
