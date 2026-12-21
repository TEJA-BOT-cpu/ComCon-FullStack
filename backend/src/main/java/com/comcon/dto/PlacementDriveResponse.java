package com.comcon.dto;

import com.comcon.entity.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PlacementDriveResponse(
    Long id, Long companyId, int placementYear, String title, LocalDate driveDate, String notes,
    List<RoleResponse> roles
) {
    public static PlacementDriveResponse from(PlacementDrive drive) {
        return new PlacementDriveResponse(drive.getId(), drive.getCompany().getId(), drive.getPlacementYear(),
            drive.getTitle(), drive.getDriveDate(), drive.getNotes(),
            drive.getRoles().stream().map(RoleResponse::from).toList());
    }

    public record RoleResponse(
        Long id, int position, String title, EmploymentType employmentType, String location, String description,
        BigDecimal annualCtcInr, BigDecimal annualBaseSalaryInr, BigDecimal joiningBonusInr, BigDecimal monthlyStipendInr,
        String preparationGuidance, List<String> skills, EligibilityResponse eligibility,
        List<RoundResponse> rounds, RecordResponse placementRecord
    ) {
        static RoleResponse from(JobRole role) {
            return new RoleResponse(role.getId(), role.getPosition(), role.getTitle(), role.getEmploymentType(),
                role.getLocation(), role.getDescription(), role.getAnnualCtcInr(), role.getAnnualBaseSalaryInr(),
                role.getJoiningBonusInr(), role.getMonthlyStipendInr(), role.getPreparationGuidance(),
                role.getSkills().stream().sorted().toList(),
                role.getEligibility() == null ? null : EligibilityResponse.from(role.getEligibility()),
                role.getRounds().stream().map(RoundResponse::from).toList(),
                role.getPlacementRecord() == null ? null : RecordResponse.from(role.getPlacementRecord()));
        }
    }

    public record EligibilityResponse(
        List<String> branches, BigDecimal minimumCgpa, Integer graduationYear, Integer maxActiveBacklogs,
        BigDecimal minimumPercentage, String additionalRequirements
    ) {
        static EligibilityResponse from(EligibilityCriteria e) {
            return new EligibilityResponse(e.getBranches().stream().sorted().toList(), e.getMinimumCgpa(),
                e.getGraduationYear(), e.getMaxActiveBacklogs(), e.getMinimumPercentage(), e.getAdditionalRequirements());
        }
    }

    public record RoundResponse(
        int roundNumber, String name, String roundType, Integer durationMinutes, InterviewDifficulty difficulty,
        String description
    ) {
        static RoundResponse from(RecruitmentRound r) {
            return new RoundResponse(r.getRoundNumber(), r.getName(), r.getRoundType(), r.getDurationMinutes(),
                r.getDifficulty(), r.getDescription());
        }
    }

    public record RecordResponse(int appliedCount, int shortlistedCount, int selectedCount) {
        static RecordResponse from(PlacementRecord r) {
            return new RecordResponse(r.getAppliedCount(), r.getShortlistedCount(), r.getSelectedCount());
        }
    }
}
