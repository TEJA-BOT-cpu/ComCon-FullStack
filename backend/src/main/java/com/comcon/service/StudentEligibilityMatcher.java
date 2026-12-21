package com.comcon.service;

import com.comcon.dto.PlacementSearchResponse.RoleMatch;
import com.comcon.dto.StudentProfile;
import com.comcon.dto.StudentRecommendationsResponse.EligibilityStatus;
import com.comcon.dto.StudentRecommendationsResponse.Recommendation;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Explainable matching: academic requirements and skill coverage are independent. */
public final class StudentEligibilityMatcher {
    private StudentEligibilityMatcher() {}

    public static Recommendation match(StudentProfile student, RoleMatch role) {
        List<String> failures = new ArrayList<>(), review = new ArrayList<>();
        boolean disclosed = !role.eligibleBranches().isEmpty() || role.minimumCgpa() != null ||
            role.minimumPercentage() != null || role.maxActiveBacklogs() != null || role.graduationYear() != null;
        if (!disclosed) review.add("No structured academic eligibility criteria have been disclosed.");
        if (!role.eligibleBranches().isEmpty()) {
            if (student.branch() == null || student.branch().isBlank()) review.add("Add your branch to check eligibility.");
            else if (role.eligibleBranches().stream().noneMatch(b -> normalize(b).equals(normalize(student.branch())))) {
                failures.add("Your branch does not match the listed eligible branches.");
            }
        }
        if (role.minimumCgpa() != null) {
            if (student.cgpa() == null) review.add("Add your CGPA to check eligibility.");
            else if (student.cgpa().compareTo(role.minimumCgpa()) < 0) failures.add("CGPA is below the listed minimum of " + role.minimumCgpa().stripTrailingZeros().toPlainString() + ".");
        }
        if (role.minimumPercentage() != null) {
            if (student.percentage() == null) review.add("Add your percentage to check eligibility; CGPA is not converted automatically.");
            else if (student.percentage().compareTo(role.minimumPercentage()) < 0) failures.add("Percentage is below the listed minimum of " + role.minimumPercentage().stripTrailingZeros().toPlainString() + "%.");
        }
        if (role.maxActiveBacklogs() != null) {
            if (student.activeBacklogs() == null) review.add("Add your active backlog count to check eligibility.");
            else if (student.activeBacklogs() > role.maxActiveBacklogs()) failures.add("Active backlogs exceed the listed maximum of " + role.maxActiveBacklogs() + ".");
        }
        if (role.graduationYear() != null) {
            if (student.graduationYear() == null) review.add("Add your graduation year to check eligibility.");
            else if (!student.graduationYear().equals(role.graduationYear())) failures.add("Graduation year differs from the required batch of " + role.graduationYear() + ".");
        }
        if (role.additionalRequirements() != null && !role.additionalRequirements().isBlank()) {
            review.add("Check the additional requirements on the placement drive.");
        }
        EligibilityStatus status = !failures.isEmpty() ? EligibilityStatus.NOT_ELIGIBLE
            : !review.isEmpty() ? EligibilityStatus.REVIEW_REQUIRED : EligibilityStatus.MEETS_LISTED_CRITERIA;
        List<String> reasons = new ArrayList<>(failures);
        reasons.addAll(review);
        if (reasons.isEmpty()) reasons.add("Your profile meets all published structured academic criteria.");

        Set<String> knownSkills = student.skills().stream().map(StudentEligibilityMatcher::normalize).collect(Collectors.toSet());
        Map<String,String> required = new LinkedHashMap<>();
        for (String skill : role.skills()) required.putIfAbsent(normalize(skill), skill);
        List<String> matched = new ArrayList<>(), missing = new ArrayList<>();
        required.forEach((key, value) -> (knownSkills.contains(key) ? matched : missing).add(value));
        // No score if either side has not provided skills. Do not treat unknown as 0%.
        Integer percent = required.isEmpty() || knownSkills.isEmpty() ? null
            : (int) Math.round(100.0 * matched.size() / required.size());
        return new Recommendation(role, status, List.copyOf(reasons), percent, List.copyOf(matched), List.copyOf(missing));
    }

    private static String normalize(String value) {
        return value.trim().toLowerCase(Locale.ROOT);
    }
}
