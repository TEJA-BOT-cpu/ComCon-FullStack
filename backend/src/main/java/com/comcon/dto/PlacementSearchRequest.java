package com.comcon.dto;

import com.comcon.entity.EmploymentType;
import java.math.BigDecimal;

public record PlacementSearchRequest(
    String q, String industry, String role, String location, Integer placementYear,
    EmploymentType employmentType, BigDecimal minCtc, BigDecimal maxCtc,
    String skills, String branch, BigDecimal cgpa, Integer backlogs,
    Integer graduationYear, BigDecimal percentage, int page, int size
) {}
