package com.comcon.service;

import com.comcon.dto.StudentNotificationResponse;
import com.comcon.dto.StudentNotificationResponse.EventType;
import com.comcon.dto.StudentNotificationResponse.Notification;
import com.comcon.exception.BadRequestException;
import com.comcon.exception.ResourceNotFoundException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PlacementNotificationService {
    private static final String VISIBLE = """
        FROM placement_drive_events e
        JOIN saved_companies s ON s.company_id=e.company_id AND s.user_id=:user
        JOIN companies c ON c.id=e.company_id
        LEFT JOIN student_notification_reads r ON r.event_id=e.id AND r.user_id=:user
        """;
    private final NamedParameterJdbcTemplate jdbc;

    public PlacementNotificationService(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    /** Called inside the same transaction as the administrator's persisted drive mutation. */
    @Transactional
    public void scheduleChanged(Long companyId, Long driveId, int year, String title, LocalDate previousDate, LocalDate newDate) {
        if (java.util.Objects.equals(previousDate,newDate)) return;
        LocalDate today = PlacementDates.today();
        if (newDate != null && !newDate.isBefore(today)) {
            insert(companyId,driveId,year,title,previousDate == null ? EventType.SCHEDULED : EventType.RESCHEDULED,newDate,previousDate);
        } else if (previousDate != null && !previousDate.isBefore(today)) {
            // A removed date or a move into the past means the old schedule is no longer upcoming.
            insert(companyId,driveId,year,title,EventType.CANCELLED,previousDate,null);
        }
    }

    @Transactional
    public void driveRemoved(Long companyId, Long driveId, int year, String title, LocalDate date) {
        if (date != null && !date.isBefore(PlacementDates.today())) {
            insert(companyId,driveId,year,title,EventType.CANCELLED,date,null);
        }
    }

    private void insert(Long companyId, Long driveId, int year, String title, EventType type, LocalDate date, LocalDate previous) {
        jdbc.update("""
            INSERT INTO placement_drive_events(company_id,drive_id,event_type,drive_title,placement_year,drive_date,previous_drive_date)
            VALUES (:company,:drive,:type,:title,:year,:date,:previous)
            """, new MapSqlParameterSource("company",companyId).addValue("drive",driveId)
            .addValue("type",type.name()).addValue("title",title).addValue("year",year)
            .addValue("date",date).addValue("previous",previous));
    }

    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        return jdbc.queryForObject("SELECT COUNT(*) " + VISIBLE + " WHERE r.event_id IS NULL",Map.of("user",userId),Long.class);
    }

    @Transactional(readOnly = true)
    public StudentNotificationResponse list(Long userId, boolean unreadOnly, int page, int size) {
        if (page < 0 || size < 1 || size > 50) throw new BadRequestException("Page must be non-negative and size must be 1–50.");
        var args = new MapSqlParameterSource("user",userId).addValue("limit",size).addValue("offset",(long)page*size);
        String filter = unreadOnly ? " WHERE r.event_id IS NULL " : "";
        long unread = unreadCount(userId);
        long total = unreadOnly ? unread : jdbc.queryForObject("SELECT COUNT(*) " + VISIBLE,args,Long.class);
        long pages = (total + size - 1)/size;
        List<Notification> items = total == 0 || page >= pages ? List.of() : jdbc.query("""
            SELECT e.id,e.company_id,c.name AS company_name,e.drive_id,e.event_type,e.drive_title,e.placement_year,
                e.drive_date,e.previous_drive_date,e.created_at,
                CASE WHEN r.event_id IS NULL THEN FALSE ELSE TRUE END AS is_read
            """ + VISIBLE + filter + """
            ORDER BY e.created_at DESC,e.id DESC LIMIT :limit OFFSET :offset
            """, args, (rs,row) -> new Notification(rs.getLong("id"),rs.getLong("company_id"),rs.getString("company_name"),
                rs.getObject("drive_id",Long.class),EventType.valueOf(rs.getString("event_type")),rs.getString("drive_title"),
                rs.getInt("placement_year"),rs.getObject("drive_date",LocalDate.class),rs.getObject("previous_drive_date",LocalDate.class),
                rs.getTimestamp("created_at").toInstant(),rs.getBoolean("is_read")));
        return new StudentNotificationResponse(items,unread,page,size,total,pages);
    }

    @Transactional
    public void markRead(Long userId, Long eventId) {
        lockUser(userId);
        var args = Map.of("user",userId,"event",eventId);
        if (jdbc.queryForList("SELECT e.id " + VISIBLE + " WHERE e.id=:event",args,Long.class).isEmpty()) {
            throw new ResourceNotFoundException("Notification not found.");
        }
        jdbc.update("""
            INSERT INTO student_notification_reads(user_id,event_id)
            SELECT :user,e.id
            """ + VISIBLE + " WHERE e.id=:event AND r.event_id IS NULL",args);
    }

    @Transactional
    public void markAllRead(Long userId) {
        lockUser(userId);
        jdbc.update("""
            INSERT INTO student_notification_reads(user_id,event_id)
            SELECT :user,e.id
            """ + VISIBLE + " WHERE r.event_id IS NULL",Map.of("user",userId));
    }

    // Same account lock used by student personalization. Serializes concurrent receipt writes and bookmark changes.
    private void lockUser(Long userId) {
        if (jdbc.queryForList("SELECT id FROM users WHERE id=:user FOR UPDATE",
            Map.of("user",userId),Long.class).isEmpty()) throw new ResourceNotFoundException("User account not found.");
    }
}
