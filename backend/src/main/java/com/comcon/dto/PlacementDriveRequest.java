package com.comcon.dto;

import com.comcon.entity.EmploymentType;
import com.comcon.entity.InterviewDifficulty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PlacementDriveRequest(
    @NotNull @Min(1990) @Max(2100) Integer placementYear,
    @NotBlank @Size(max = 200) String title,
    LocalDate driveDate,
    @Size(max = 10000) String notes,
    @NotEmpty @Size(max = 30) List<@NotNull @Valid RoleRequest> roles
) {
    public record RoleRequest(
        @NotBlank @Size(max = 150) String title,
        @NotNull EmploymentType employmentType,
        @Size(max = 200) String location,
        @Size(max = 10000) String description,
        @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal annualCtcInr,
        @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal annualBaseSalaryInr,
        @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal joiningBonusInr,
        @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal monthlyStipendInr,
        @Size(max = 10000) String preparationGuidance,
        @Size(max = 50) List<@NotBlank @Size(max = 100) String> skills,
        @Valid EligibilityRequest eligibility,
        @Size(max = 30) List<@NotNull @Valid RoundRequest> rounds,
        @Valid RecordRequest placementRecord
    ) {}

    public record EligibilityRequest(
        @Size(max = 50) List<@NotBlank @Size(max = 100) String> branches,
        @DecimalMin("0") @DecimalMax("10") @Digits(integer = 2, fraction = 2) BigDecimal minimumCgpa,
        @Min(1990) @Max(2100) Integer graduationYear,
        @PositiveOrZero Integer maxActiveBacklogs,
        @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal minimumPercentage,
        @Size(max = 5000) String additionalRequirements
    ) {}

    public record RoundRequest(
        @NotBlank @Size(max = 150) String name,
        @NotBlank @Size(max = 100) String roundType,
        @Positive @Max(1440) Integer durationMinutes,
        InterviewDifficulty difficulty,
        @Size(max = 5000) String description
    ) {}

    public record RecordRequest(
        @NotNull @PositiveOrZero Integer appliedCount,
        @NotNull @PositiveOrZero Integer shortlistedCount,
        @NotNull @PositiveOrZero Integer selectedCount
    ) {}
}
