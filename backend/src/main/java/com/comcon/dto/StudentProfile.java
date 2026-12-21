package com.comcon.dto;

import java.math.BigDecimal;
import java.util.List;

/** Null academic values mean unknown, never zero. The owner is taken from the session. */
public record StudentProfile(
    String branch, Integer graduationYear, BigDecimal cgpa, BigDecimal percentage,
    Integer activeBacklogs, List<String> skills
) {
    public static StudentProfile empty() {
        return new StudentProfile(null, null, null, null, null, List.of());
    }
}
