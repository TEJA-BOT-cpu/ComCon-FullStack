package com.comcon.controller;

import com.comcon.service.CompanyLogoService;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/companies/{id}/logo")
public class CompanyLogoController {
    private final CompanyLogoService logos;

    public CompanyLogoController(CompanyLogoService logos) {
        this.logos = logos;
    }

    @GetMapping
    public ResponseEntity<byte[]> get(@PathVariable Long id) {
        var logo = logos.getLogo(id);
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(logo.contentType()))
            .contentLength(logo.data().length)
            .cacheControl(CacheControl.noStore())
            .header("X-Content-Type-Options", "nosniff")
            .body(logo.data());
    }

    @PutMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> upload(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        logos.upload(id, file);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> remove(@PathVariable Long id) {
        logos.remove(id);
        return ResponseEntity.noContent().build();
    }
}
