package com.comcon.dto;

import java.util.List;

public record AdminDashboardStatsResponse(
    long totalCompanies,
    long totalUsers,
    long totalAlumniExperiences,
    long totalAdmins,
    List<CompanyResponse> recentCompanies,
    List<AlumniExperienceResponse> recentExperiences
) {}
