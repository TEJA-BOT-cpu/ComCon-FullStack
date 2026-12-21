package com.comcon.controller;

import com.comcon.dto.CompanyProfileRequest;
import com.comcon.dto.CompanyProfileResponse;
import com.comcon.dto.PlacementDriveRequest;
import com.comcon.dto.PlacementDriveResponse;
import com.comcon.service.PlacementDriveService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/companies/{companyId}")
public class PlacementDriveController {
    private final PlacementDriveService service;

    public PlacementDriveController(PlacementDriveService service) {
        this.service = service;
    }

    @GetMapping("/placement-profile")
    public CompanyProfileResponse getProfile(@PathVariable Long companyId) {
        return service.getProfile(companyId);
    }

    @PutMapping("/placement-profile")
    @PreAuthorize("hasRole('ADMIN')")
    public CompanyProfileResponse updateProfile(@PathVariable Long companyId, @Valid @RequestBody CompanyProfileRequest request) {
        return service.updateProfile(companyId, request);
    }

    @GetMapping("/placement-drives")
    public List<PlacementDriveResponse> list(@PathVariable Long companyId) {
        return service.list(companyId);
    }

    @GetMapping("/placement-drives/{driveId}")
    public PlacementDriveResponse get(@PathVariable Long companyId, @PathVariable Long driveId) {
        return service.get(companyId, driveId);
    }

    @PostMapping("/placement-drives")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PlacementDriveResponse> create(@PathVariable Long companyId, @Valid @RequestBody PlacementDriveRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(companyId, request));
    }

    @PutMapping("/placement-drives/{driveId}")
    @PreAuthorize("hasRole('ADMIN')")
    public PlacementDriveResponse update(@PathVariable Long companyId, @PathVariable Long driveId, @Valid @RequestBody PlacementDriveRequest request) {
        return service.update(companyId, driveId, request);
    }

    @DeleteMapping("/placement-drives/{driveId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long companyId, @PathVariable Long driveId) {
        service.delete(companyId, driveId);
        return ResponseEntity.noContent().build();
    }
}
