package com.comcon.dto;

import jakarta.validation.constraints.*;

public record CompanyProfileRequest(
    @Min(1800) @Max(2100) Integer foundedYear,
    @Size(max = 100) String companySize,
    @Size(max = 500) @Pattern(regexp = "^$|^https?://.*", message = "Careers URL must start with http:// or https://")
    String careersUrl
) {}
