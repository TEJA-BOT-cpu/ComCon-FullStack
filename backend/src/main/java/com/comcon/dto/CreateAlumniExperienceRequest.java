package com.comcon.dto;

import com.comcon.entity.InterviewDifficulty;
import jakarta.validation.constraints.*;

public record CreateAlumniExperienceRequest(
    @Size(max = 150, message = "Author name must not exceed 150 characters")
    String authorName,

    @NotNull(message = "Graduation year is required")
    @Min(value = 1990, message = "Graduation year must be 1990 or later")
    @Max(value = 2100, message = "Graduation year must be 2100 or earlier")
    Integer graduationYear,

    @NotBlank(message = "Department or branch is required")
    @Size(max = 120, message = "Department must not exceed 120 characters")
    String department,

    @NotBlank(message = "Job role is required")
    @Size(max = 150, message = "Job role must not exceed 150 characters")
    String jobRole,

    @NotNull(message = "Placement year is required")
    @Min(value = 1990, message = "Placement year must be 1990 or later")
    @Max(value = 2100, message = "Placement year must be 2100 or earlier")
    Integer placementYear,

    @NotNull(message = "Interview difficulty is required")
    InterviewDifficulty interviewDifficulty,

    @NotBlank(message = "Recruitment process details are required")
    @Size(max = 10000, message = "Recruitment process is too long")
    String recruitmentProcess,

    @Size(max = 10000, message = "Interview questions text is too long")
    String interviewQuestions,

    @Size(max = 10000, message = "Preparation strategy text is too long")
    String preparationStrategy,

    @NotBlank(message = "Overall experience is required")
    @Size(max = 10000, message = "Overall experience is too long")
    String overallExperience,

    @Size(max = 5000, message = "Advice text is too long")
    String adviceForStudents,

    @NotNull(message = "Rating is required")
    @Min(value = 1, message = "Rating must be between 1 and 5")
    @Max(value = 5, message = "Rating must be between 1 and 5")
    Integer rating
) {}
