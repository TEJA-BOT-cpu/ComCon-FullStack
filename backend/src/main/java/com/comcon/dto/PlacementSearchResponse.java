package com.comcon.dto;

import com.comcon.entity.EmploymentType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PlacementSearchResponse(
    List<RoleMatch> items, int page, int size, long totalElements, long totalPages
) {
    public record RoleMatch(
        Long companyId, String companyName, String industry, String headquarters,
        Long driveId, String driveTitle, Integer placementYear, LocalDate driveDate,
        Long roleId, String roleTitle, EmploymentType employmentType, String location,
        BigDecimal annualCtcInr, BigDecimal monthlyStipendInr,
        BigDecimal minimumCgpa, Integer maxActiveBacklogs, Integer graduationYear,
        BigDecimal minimumPercentage, String additionalRequirements,
        List<String> skills, List<String> eligibleBranches
    ) {}
}
