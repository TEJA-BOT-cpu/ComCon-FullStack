package com.comcon.dto;

import com.comcon.entity.Company;
import java.time.Instant;

public record CompanyResponse(
    Long id,
    String name,
    String logoUrl,
    boolean hasUploadedLogo,
    String industry,
    String headquarters,
    String website,
    String description,
    String jobRoles,
    String recruitmentProcess,
    String eligibilityCriteria,
    String requiredSkills,
    String preparationInfo,
    String salaryInfo,
    boolean featured,
    long alumniExperienceCount,
    Instant createdAt,
    Instant updatedAt
) {
    public static CompanyResponse from(Company company, long alumniExperienceCount, boolean hasUploadedLogo) {
        return new CompanyResponse(
            company.getId(),
            company.getName(),
            company.getLogoUrl(),
            hasUploadedLogo,
            company.getIndustry(),
            company.getHeadquarters(),
            company.getWebsite(),
            company.getDescription(),
            company.getJobRoles(),
            company.getRecruitmentProcess(),
            company.getEligibilityCriteria(),
            company.getRequiredSkills(),
            company.getPreparationInfo(),
            company.getSalaryInfo(),
            company.isFeatured(),
            alumniExperienceCount,
            company.getCreatedAt(),
            company.getUpdatedAt()
        );
    }
}
