-- Calendar queries use the existing date-only schedule.
CREATE INDEX IF NOT EXISTS idx_placement_drives_date ON placement_drives(drive_date);

-- One event per schedule change, shared by students who save the company.
-- Keep schedule history when a drive is deleted, but remove it if the company is deleted.
CREATE TABLE placement_drive_events (
    id BIGSERIAL PRIMARY KEY,
    company_id BIGINT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    drive_id BIGINT REFERENCES placement_drives(id) ON DELETE SET NULL,
    event_type VARCHAR(20) NOT NULL CHECK (event_type IN ('SCHEDULED','RESCHEDULED','CANCELLED')),
    drive_title VARCHAR(200) NOT NULL,
    placement_year INTEGER NOT NULL CHECK (placement_year BETWEEN 1990 AND 2100),
    drive_date DATE NOT NULL,
    previous_drive_date DATE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_placement_events_company ON placement_drive_events(company_id, created_at DESC, id DESC);
CREATE INDEX idx_placement_events_drive ON placement_drive_events(drive_id);

CREATE TABLE student_notification_reads (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_id BIGINT NOT NULL REFERENCES placement_drive_events(id) ON DELETE CASCADE,
    read_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, event_id)
);
CREATE INDEX idx_student_notification_reads_event ON student_notification_reads(event_id);

-- Existing scheduled drives should also appear for students who already saved their companies.
INSERT INTO placement_drive_events(company_id, drive_id, event_type, drive_title, placement_year, drive_date)
SELECT company_id, id, 'SCHEDULED', title, placement_year, drive_date
FROM placement_drives
WHERE drive_date >= CAST(CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata' AS DATE);
