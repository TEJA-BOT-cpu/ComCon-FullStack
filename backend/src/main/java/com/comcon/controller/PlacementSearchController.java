package com.comcon.controller;

import com.comcon.dto.PlacementSearchRequest;
import com.comcon.dto.PlacementSearchResponse;
import com.comcon.entity.EmploymentType;
import com.comcon.service.PlacementSearchService;
import java.math.BigDecimal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/companies/placement-search")
public class PlacementSearchController {
    private final PlacementSearchService service;

    public PlacementSearchController(PlacementSearchService service) {
        this.service = service;
    }

    @GetMapping
    public PlacementSearchResponse search(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) String industry,
        @RequestParam(required = false) String role,
        @RequestParam(required = false) String location,
        @RequestParam(required = false) Integer placementYear,
        @RequestParam(required = false) EmploymentType employmentType,
        @RequestParam(required = false) BigDecimal minCtc,
        @RequestParam(required = false) BigDecimal maxCtc,
        @RequestParam(required = false) String skills,
        @RequestParam(required = false) String branch,
        @RequestParam(required = false) BigDecimal cgpa,
        @RequestParam(required = false) Integer backlogs,
        @RequestParam(required = false) Integer graduationYear,
        @RequestParam(required = false) BigDecimal percentage,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return service.search(new PlacementSearchRequest(q, industry, role, location, placementYear,
            employmentType, minCtc, maxCtc, skills, branch, cgpa, backlogs, graduationYear, percentage, page, size));
    }
}
