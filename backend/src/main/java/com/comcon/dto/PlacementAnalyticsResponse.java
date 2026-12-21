package com.comcon.dto;

import java.math.BigDecimal;
import java.util.List;

public record PlacementAnalyticsResponse(
    Integer placementYear, Summary summary, List<YearStats> yearlyTrends,
    List<CompanyStats> companies, List<SkillStats> topSkills
) {
    // Each role contributes at most one placement record and one annual CTC.
    // Counts in placement records are role-level totals, not distinct students.
    public record Summary(
        long companyCount, long driveCount, long roleCount,
        long reportedOutcomeRoles, Long appliedCount, Long shortlistedCount, Long selectedCount,
        BigDecimal selectionRatePercent,
        long reportedCtcRoles, BigDecimal minimumCtcInr, BigDecimal averageCtcInr, BigDecimal maximumCtcInr
    ) {}
    public record YearStats(int placementYear, Summary summary) {}
    public record CompanyStats(long companyId, String companyName, String industry, Summary summary) {}
    public record SkillStats(String skill, long roleCount) {}
}
