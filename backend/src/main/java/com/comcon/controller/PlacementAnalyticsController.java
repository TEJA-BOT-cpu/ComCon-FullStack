package com.comcon.controller;

import com.comcon.dto.PlacementAnalyticsResponse;
import com.comcon.service.PlacementAnalyticsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/companies/placement-analytics")
public class PlacementAnalyticsController {
    private final PlacementAnalyticsService service;

    public PlacementAnalyticsController(PlacementAnalyticsService service) {
        this.service = service;
    }

    @GetMapping
    public PlacementAnalyticsResponse analytics(@RequestParam(required = false) Integer placementYear) {
        return service.getAnalytics(placementYear);
    }
}
