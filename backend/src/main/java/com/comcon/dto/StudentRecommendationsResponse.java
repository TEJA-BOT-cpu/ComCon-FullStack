package com.comcon.dto;

import com.comcon.dto.PlacementSearchResponse.RoleMatch;
import java.util.List;

public record StudentRecommendationsResponse(
    List<Integer> availableYears, Integer placementYear, List<Recommendation> items,
    int page, int size, long totalElements, long totalPages,
    long meetsCriteriaCount, long reviewRequiredCount, long notEligibleCount
) {
    public enum EligibilityStatus { MEETS_LISTED_CRITERIA, REVIEW_REQUIRED, NOT_ELIGIBLE }

    public record Recommendation(
        RoleMatch role, EligibilityStatus eligibilityStatus, List<String> reasons,
        Integer skillMatchPercent, List<String> matchedSkills, List<String> skillsToReview
    ) {}
}
