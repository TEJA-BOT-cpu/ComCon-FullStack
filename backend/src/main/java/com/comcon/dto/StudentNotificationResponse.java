package com.comcon.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record StudentNotificationResponse(
    List<Notification> items, long unreadCount, int page, int size, long totalElements, long totalPages
) {
    public enum EventType { SCHEDULED, RESCHEDULED, CANCELLED }

    public record Notification(
        Long id, Long companyId, String companyName, Long driveId, EventType eventType,
        String driveTitle, int placementYear, LocalDate driveDate, LocalDate previousDriveDate,
        Instant createdAt, boolean read
    ) {}
}
