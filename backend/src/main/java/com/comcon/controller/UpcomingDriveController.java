package com.comcon.controller;

import com.comcon.dto.UpcomingDrivesResponse;
import com.comcon.service.UpcomingDriveService;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/companies/upcoming-drives")
public class UpcomingDriveController {
    private final UpcomingDriveService service;
    public UpcomingDriveController(UpcomingDriveService service) { this.service = service; }

    @GetMapping
    public UpcomingDrivesResponse upcoming(
        @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate to,
        @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate day,
        @RequestParam(defaultValue="0") int page, @RequestParam(defaultValue="12") int size
    ) {
        return service.upcoming(from,to,day,page,size);
    }
}
