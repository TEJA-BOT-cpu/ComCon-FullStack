package com.comcon.controller;

import com.comcon.dto.AlumniExperienceResponse;
import com.comcon.dto.CreateAlumniExperienceRequest;
import com.comcon.service.AlumniExperienceService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AlumniExperienceController {

    private final AlumniExperienceService alumniExperienceService;

    public AlumniExperienceController(AlumniExperienceService alumniExperienceService) {
        this.alumniExperienceService = alumniExperienceService;
    }

    @GetMapping("/companies/{companyId}/experiences")
    public ResponseEntity<List<AlumniExperienceResponse>> getCompanyExperiences(@PathVariable Long companyId) {
        return ResponseEntity.ok(alumniExperienceService.getExperiencesForCompany(companyId));
    }

    @PostMapping("/companies/{companyId}/experiences")
    public ResponseEntity<AlumniExperienceResponse> submitExperience(
        @PathVariable Long companyId,
        @Valid @RequestBody CreateAlumniExperienceRequest request,
        Authentication authentication
    ) {
        AlumniExperienceResponse created = alumniExperienceService.createExperience(companyId, request, authentication);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/experiences/mine")
    public ResponseEntity<List<AlumniExperienceResponse>> getMyExperiences(Authentication authentication) {
        return ResponseEntity.ok(alumniExperienceService.getMyExperiences(authentication));
    }
}
