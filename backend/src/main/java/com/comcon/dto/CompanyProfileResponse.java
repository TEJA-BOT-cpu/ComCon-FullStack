package com.comcon.dto;

import com.comcon.entity.Company;

public record CompanyProfileResponse(Long companyId, Integer foundedYear, String companySize, String careersUrl) {
    public static CompanyProfileResponse from(Company company) {
        return new CompanyProfileResponse(company.getId(), company.getFoundedYear(), company.getCompanySize(), company.getCareersUrl());
    }
}
