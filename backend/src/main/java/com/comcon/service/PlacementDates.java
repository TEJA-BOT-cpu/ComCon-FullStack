package com.comcon.service;

import java.time.LocalDate;
import java.time.ZoneId;

public final class PlacementDates {
    // Campus scheduling is date-only in the college's local timezone.
    public static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    private PlacementDates() {}

    public static LocalDate today() { return LocalDate.now(ZONE); }
}
