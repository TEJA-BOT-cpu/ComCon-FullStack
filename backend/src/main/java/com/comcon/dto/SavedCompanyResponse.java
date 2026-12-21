package com.comcon.dto;

public record SavedCompanyResponse(
    Long id, String name, String industry, String headquarters, String logoUrl, boolean hasUploadedLogo
) {}
