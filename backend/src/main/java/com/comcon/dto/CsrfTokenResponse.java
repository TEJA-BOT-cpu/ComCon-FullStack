package com.comcon.dto;

public record CsrfTokenResponse(
    String token,
    String headerName,
    String parameterName
) {}
