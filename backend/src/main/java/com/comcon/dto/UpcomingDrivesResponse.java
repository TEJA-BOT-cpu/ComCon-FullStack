package com.comcon.dto;

import java.time.LocalDate;
import java.util.List;

public record UpcomingDrivesResponse(
    LocalDate today, LocalDate from, LocalDate to, LocalDate selectedDate,
    List<DayCount> days, List<Drive> items, int page, int size, long totalElements, long totalPages
) {
    public record DayCount(LocalDate date, long count) {}
    public record Drive(
        Long id, Long companyId, String companyName, String industry, String headquarters,
        String title, int placementYear, LocalDate driveDate, long roleCount
    ) {}
}
