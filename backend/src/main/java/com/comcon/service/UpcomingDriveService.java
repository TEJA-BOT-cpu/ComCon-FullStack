package com.comcon.service;

import com.comcon.dto.UpcomingDrivesResponse;
import com.comcon.dto.UpcomingDrivesResponse.DayCount;
import com.comcon.dto.UpcomingDrivesResponse.Drive;
import com.comcon.exception.BadRequestException;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UpcomingDriveService {
    private final NamedParameterJdbcTemplate jdbc;

    public UpcomingDriveService(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    @Transactional(readOnly = true)
    public UpcomingDrivesResponse upcoming(LocalDate from, LocalDate to, LocalDate day, int page, int size) {
        LocalDate today = PlacementDates.today();
        LocalDate start = from == null ? today : from;
        if (start.getYear() < 1990 || start.getYear() > 2100) throw new BadRequestException("Calendar dates must be between 1990 and 2100.");
        LocalDate end = to == null ? start.plusDays(30) : to;
        if (end.getYear() < 1990 || end.getYear() > 2100 || end.isBefore(start) || ChronoUnit.DAYS.between(start,end) > 92) {
            throw new BadRequestException("Choose a valid date range of at most 93 days between 1990 and 2100.");
        }
        if (day != null && (day.isBefore(start) || day.isAfter(end))) throw new BadRequestException("Selected day must be within the calendar range.");
        if (page < 0 || size < 1 || size > 50) throw new BadRequestException("Page must be non-negative and size must be 1–50.");
        var params = new MapSqlParameterSource("start", start.isBefore(today) ? today : start)
            .addValue("end", end).addValue("day", day).addValue("limit", size).addValue("offset", (long) page * size);
        String range = " WHERE d.drive_date BETWEEN :start AND :end ";
        List<DayCount> days = jdbc.query("SELECT d.drive_date, COUNT(*) AS drive_count FROM placement_drives d " + range
            + " GROUP BY d.drive_date ORDER BY d.drive_date", params,
            (rs,row) -> new DayCount(rs.getObject("drive_date", LocalDate.class),rs.getLong("drive_count")));
        String filter = range + (day == null ? "" : " AND d.drive_date = :day ");
        long total = jdbc.queryForObject("SELECT COUNT(*) FROM placement_drives d " + filter, params, Long.class);
        long pages = (total + size - 1) / size;
        List<Drive> items = total == 0 || page >= pages ? List.of() : jdbc.query("""
            SELECT d.id, c.id AS company_id, c.name AS company_name, c.industry, c.headquarters,
                d.title, d.placement_year, d.drive_date,
                (SELECT COUNT(*) FROM placement_job_roles r WHERE r.drive_id=d.id) AS role_count
            FROM placement_drives d JOIN companies c ON c.id=d.company_id
            """ + filter + """
            ORDER BY d.drive_date, LOWER(c.name), d.id LIMIT :limit OFFSET :offset
            """, params, (rs,row) -> new Drive(rs.getLong("id"),rs.getLong("company_id"),rs.getString("company_name"),
                rs.getString("industry"),rs.getString("headquarters"),rs.getString("title"),rs.getInt("placement_year"),
                rs.getObject("drive_date",LocalDate.class),rs.getLong("role_count")));
        return new UpcomingDrivesResponse(today,start,end,day,days,items,page,size,total,pages);
    }
}
