package com.comcon.controller;

import com.comcon.dto.HealthResponse;
import com.comcon.repo.CompanyRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class HealthController {

    private final CompanyRepository companyRepository;

    public HealthController(CompanyRepository companyRepository) {
        this.companyRepository = companyRepository;
    }

    @GetMapping("/health")
    public ResponseEntity<HealthResponse> health() {
        try {
            companyRepository.count();
            return ResponseEntity.ok(new HealthResponse("UP", "UP"));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(new HealthResponse("DEGRADED", "DOWN"));
        }
    }
}
