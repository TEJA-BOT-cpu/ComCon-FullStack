package com.comcon.dto;

import com.comcon.entity.AlumniExperience;
import com.comcon.entity.InterviewDifficulty;
import java.time.Instant;

public record AlumniExperienceResponse(
    Long id,
    Long companyId,
    String companyName,
    Long authorId,
    String authorName,
    String authorProfileImage,
    Integer graduationYear,
    String department,
    String jobRole,
    Integer placementYear,
    InterviewDifficulty interviewDifficulty,
    String recruitmentProcess,
    String interviewQuestions,
    String preparationStrategy,
    String overallExperience,
    String adviceForStudents,
    Integer rating,
    boolean verified,
    Instant createdAt,
    Instant updatedAt
) {
    public static AlumniExperienceResponse from(AlumniExperience exp) {
        return new AlumniExperienceResponse(
            exp.getId(),
            exp.getCompany().getId(),
            exp.getCompany().getName(),
            exp.getUser().getId(),
            exp.getAuthorName(),
            exp.getUser().getProfileImage(),
            exp.getGraduationYear(),
            exp.getDepartment(),
            exp.getJobRole(),
            exp.getPlacementYear(),
            exp.getInterviewDifficulty(),
            exp.getRecruitmentProcess(),
            exp.getInterviewQuestions(),
            exp.getPreparationStrategy(),
            exp.getOverallExperience(),
            exp.getAdviceForStudents(),
            exp.getRating(),
            exp.isVerified(),
            exp.getCreatedAt(),
            exp.getUpdatedAt()
        );
    }
}
