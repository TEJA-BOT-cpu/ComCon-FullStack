package com.comcon;

import static org.junit.jupiter.api.Assertions.*;

import com.comcon.dto.StudentNotificationResponse.EventType;
import com.comcon.exception.BadRequestException;
import com.comcon.exception.ResourceNotFoundException;
import com.comcon.service.PlacementDates;
import com.comcon.service.PlacementNotificationService;
import com.comcon.service.UpcomingDriveService;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

class UpcomingDriveNotificationTests {
    private SingleConnectionDataSource ds;
    private JdbcTemplate sql;
    private UpcomingDriveService calendar;
    private PlacementNotificationService notices;
    private LocalDate today;

    @BeforeEach
    void setup() {
        today=PlacementDates.today();
        ds=new SingleConnectionDataSource("jdbc:h2:mem:drives_"+UUID.randomUUID()+";MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE","sa","",true);
        sql=new JdbcTemplate(ds);
        sql.execute("CREATE TABLE users(id BIGINT PRIMARY KEY)");
        sql.execute("CREATE TABLE companies(id BIGINT PRIMARY KEY,name VARCHAR(200),industry VARCHAR(150),headquarters VARCHAR(200))");
        sql.execute("INSERT INTO users VALUES(1),(2),(3)");
        sql.execute("INSERT INTO companies VALUES (1,'Alpha','Software','Hyderabad'),(2,'Beta','IT','Pune')");
        for(String migration:List.of("V2__expand_company_schema.sql","V4__student_personalization.sql")) {
            new ResourceDatabasePopulator(new ClassPathResource("db/migration/"+migration)).execute(ds);
        }
        sql.update("INSERT INTO saved_companies(user_id,company_id) VALUES (1,1),(2,1),(3,2)");
        sql.update("INSERT INTO placement_drives(company_id,placement_year,title,drive_date) VALUES (1,2027,'Today',?),(1,2027,'Later',?),(2,2027,'Same day',?),(1,2026,'Past',?),(1,2027,'Undated',NULL)",
            today,today.plusDays(2),today.plusDays(2),today.minusDays(1));
        sql.update("INSERT INTO placement_job_roles(drive_id,role_order,title,employment_type) VALUES (1,1,'Engineer','FULL_TIME'),(1,2,'Intern','INTERNSHIP')");
        new ResourceDatabasePopulator(new ClassPathResource("db/migration/V5__upcoming_drives_and_notifications.sql")).execute(ds);
        var jdbc=new NamedParameterJdbcTemplate(ds);
        calendar=new UpcomingDriveService(jdbc); notices=new PlacementNotificationService(jdbc);
    }

    @AfterEach
    void close() { ds.destroy(); }

    @Test
    void calendarIncludesTodayAndFutureOnlyAndCountsDistinctDrives() {
        var result=calendar.upcoming(today.minusDays(2),today.plusDays(7),null,0,2);
        assertEquals(3,result.totalElements());
        assertEquals(2,result.totalPages());
        assertEquals(2,result.days().size());
        assertEquals(2,result.days().get(1).count());
        assertEquals("Today",result.items().getFirst().title());
        assertEquals(2,result.items().getFirst().roleCount());
        var second=calendar.upcoming(today,today.plusDays(7),null,1,2);
        assertEquals("Beta",second.items().getFirst().companyName());
        var selected=calendar.upcoming(today,today.plusDays(7),today.plusDays(2),0,12);
        assertEquals(2,selected.totalElements());
        assertEquals(2,selected.days().size());
        assertTrue(calendar.upcoming(today.minusDays(7),today.minusDays(1),null,0,12).items().isEmpty());
    }

    @Test
    void rejectsInvalidCalendarRangesAndPages() {
        assertThrows(BadRequestException.class,()->calendar.upcoming(today,today.minusDays(1),null,0,12));
        assertThrows(BadRequestException.class,()->calendar.upcoming(today,today.plusDays(93),null,0,12));
        assertThrows(BadRequestException.class,()->calendar.upcoming(today,today.plusDays(2),today.plusDays(3),0,12));
        assertThrows(BadRequestException.class,()->calendar.upcoming(today,today,null,-1,12));
        assertThrows(BadRequestException.class,()->notices.list(1L,true,0,51));
    }

    @Test
    void backfillAndReadReceiptsArePrivateAndIdempotent() {
        assertEquals(2,notices.unreadCount(1L));
        assertEquals(2,notices.unreadCount(2L));
        assertEquals(1,notices.unreadCount(3L));
        var event=notices.list(1L,true,0,12).items().getFirst();
        assertThrows(ResourceNotFoundException.class,()->notices.markRead(3L,event.id()));
        notices.markRead(1L,event.id()); notices.markRead(1L,event.id());
        assertEquals(1,notices.unreadCount(1L));
        assertEquals(2,notices.unreadCount(2L));
        notices.markAllRead(1L); notices.markAllRead(1L);
        assertEquals(0,notices.unreadCount(1L));
        assertEquals(2,notices.list(1L,false,0,12).totalElements());
        assertTrue(notices.list(1L,true,0,12).items().isEmpty());
        sql.update("DELETE FROM saved_companies WHERE user_id=1 AND company_id=1");
        assertTrue(notices.list(1L,false,0,12).items().isEmpty());
        sql.update("INSERT INTO saved_companies(user_id,company_id) VALUES (1,1)");
        assertEquals(0,notices.unreadCount(1L));
    }

    @Test
    void scheduleChangesAndDeletionProduceOneEventEach() {
        notices.markAllRead(1L);
        LocalDate original=today.plusDays(2), updated=today.plusDays(4);
        notices.scheduleChanged(1L,2L,2027,"Later",original,original);
        assertEquals(0,notices.unreadCount(1L));
        sql.update("UPDATE placement_drives SET drive_date=? WHERE id=2",updated);
        notices.scheduleChanged(1L,2L,2027,"Later",original,updated);
        var change=notices.list(1L,true,0,12).items().getFirst();
        assertEquals(EventType.RESCHEDULED,change.eventType());
        assertEquals(original,change.previousDriveDate());
        assertEquals(updated,change.driveDate());
        assertEquals(updated,calendar.upcoming(today,today.plusDays(7),updated,0,12).items().getFirst().driveDate());

        notices.driveRemoved(1L,2L,2027,"Later",updated);
        sql.update("DELETE FROM placement_drives WHERE id=2");
        var cancelled=notices.list(1L,true,0,12).items().getFirst();
        assertEquals(EventType.CANCELLED,cancelled.eventType());
        assertNull(cancelled.driveId());
        assertTrue(calendar.upcoming(today,today.plusDays(7),updated,0,12).items().isEmpty());
        assertEquals(2,notices.unreadCount(1L));

        sql.update("DELETE FROM companies WHERE id=1");
        assertEquals(0,notices.list(1L,false,0,12).totalElements());
    }

    @Test
    void newlyDatedAndClearedDrivesProduceAlertsButPastDatesDoNot() {
        notices.markAllRead(1L);
        LocalDate due=today.plusDays(1);
        sql.update("UPDATE placement_drives SET drive_date=? WHERE id=5",due);
        notices.scheduleChanged(1L,5L,2027,"Undated",null,due);
        assertEquals(EventType.SCHEDULED,notices.list(1L,true,0,12).items().getFirst().eventType());
        sql.update("UPDATE placement_drives SET drive_date=NULL WHERE id=5");
        notices.scheduleChanged(1L,5L,2027,"Undated",due,null);
        assertEquals(EventType.CANCELLED,notices.list(1L,true,0,12).items().getFirst().eventType());
        notices.scheduleChanged(1L,4L,2026,"Past",null,today.minusDays(1));
        assertEquals(2,notices.unreadCount(1L));
    }
}
