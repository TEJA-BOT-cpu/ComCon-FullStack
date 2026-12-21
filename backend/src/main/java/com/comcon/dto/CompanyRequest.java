package com.comcon.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CompanyRequest(
    @NotBlank(message = "Company name is required")
    @Size(max = 200, message = "Company name must not exceed 200 characters")
    String name,

    @Size(max = 1024, message = "Logo URL must not exceed 1024 characters")
    @Pattern(regexp = "^$|^https?://.*", message = "Logo URL must start with http:// or https://")
    String logoUrl,

    @NotBlank(message = "Industry is required")
    @Size(max = 150, message = "Industry must not exceed 150 characters")
    String industry,

    @NotBlank(message = "Headquarters is required")
    @Size(max = 200, message = "Headquarters must not exceed 200 characters")
    String headquarters,

    @Size(max = 500, message = "Website URL must not exceed 500 characters")
    @Pattern(regexp = "^$|^https?://.*", message = "Website URL must start with http:// or https://")
    String website,

    @NotBlank(message = "Company description is required")
    @Size(max = 10000, message = "Description is too long")
    String description,

    @Size(max = 5000, message = "Job roles text is too long")
    String jobRoles,

    @Size(max = 10000, message = "Recruitment process text is too long")
    String recruitmentProcess,

    @Size(max = 5000, message = "Eligibility criteria text is too long")
    String eligibilityCriteria,

    @Size(max = 5000, message = "Required skills text is too long")
    String requiredSkills,

    @Size(max = 10000, message = "Preparation info text is too long")
    String preparationInfo,

    @Size(max = 255, message = "Salary info must not exceed 255 characters")
    String salaryInfo,

    Boolean featured
) {}
