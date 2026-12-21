-- Additive placement data model; all V1 company and alumni data remains intact.
ALTER TABLE companies ADD COLUMN founded_year INTEGER CHECK (founded_year BETWEEN 1800 AND 2100);
ALTER TABLE companies ADD COLUMN company_size VARCHAR(100);
ALTER TABLE companies ADD COLUMN careers_url VARCHAR(500);

CREATE TABLE placement_drives (
    id BIGSERIAL PRIMARY KEY,
    company_id BIGINT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    placement_year INTEGER NOT NULL CHECK (placement_year BETWEEN 1990 AND 2100),
    title VARCHAR(200) NOT NULL,
    drive_date DATE,
    notes TEXT
);
CREATE INDEX idx_placement_drives_company_year ON placement_drives(company_id, placement_year DESC);

CREATE TABLE placement_job_roles (
    id BIGSERIAL PRIMARY KEY,
    drive_id BIGINT NOT NULL REFERENCES placement_drives(id) ON DELETE CASCADE,
    role_order INTEGER NOT NULL CHECK (role_order >= 1),
    title VARCHAR(150) NOT NULL,
    employment_type VARCHAR(30) NOT NULL CHECK (employment_type IN ('FULL_TIME','INTERNSHIP','INTERNSHIP_WITH_PPO','CONTRACT','OTHER')),
    location VARCHAR(200),
    description TEXT,
    annual_ctc_inr NUMERIC(12,2) CHECK (annual_ctc_inr >= 0),
    annual_base_salary_inr NUMERIC(12,2) CHECK (annual_base_salary_inr >= 0),
    joining_bonus_inr NUMERIC(12,2) CHECK (joining_bonus_inr >= 0),
    monthly_stipend_inr NUMERIC(12,2) CHECK (monthly_stipend_inr >= 0),
    preparation_guidance TEXT,
    CONSTRAINT uq_placement_role_order UNIQUE (drive_id, role_order),
    CONSTRAINT ck_placement_salary CHECK (annual_ctc_inr IS NULL OR annual_base_salary_inr IS NULL OR annual_base_salary_inr <= annual_ctc_inr)
);

CREATE TABLE placement_role_skills (
    role_id BIGINT NOT NULL REFERENCES placement_job_roles(id) ON DELETE CASCADE,
    skill VARCHAR(100) NOT NULL,
    PRIMARY KEY (role_id, skill)
);

CREATE TABLE placement_eligibility (
    id BIGSERIAL PRIMARY KEY,
    role_id BIGINT NOT NULL UNIQUE REFERENCES placement_job_roles(id) ON DELETE CASCADE,
    minimum_cgpa NUMERIC(4,2) CHECK (minimum_cgpa BETWEEN 0 AND 10),
    graduation_year INTEGER CHECK (graduation_year BETWEEN 1990 AND 2100),
    max_active_backlogs INTEGER CHECK (max_active_backlogs >= 0),
    minimum_percentage NUMERIC(5,2) CHECK (minimum_percentage BETWEEN 0 AND 100),
    additional_requirements TEXT
);

CREATE TABLE placement_eligible_branches (
    eligibility_id BIGINT NOT NULL REFERENCES placement_eligibility(id) ON DELETE CASCADE,
    branch VARCHAR(100) NOT NULL,
    PRIMARY KEY (eligibility_id, branch)
);

CREATE TABLE placement_recruitment_rounds (
    id BIGSERIAL PRIMARY KEY,
    role_id BIGINT NOT NULL REFERENCES placement_job_roles(id) ON DELETE CASCADE,
    round_number INTEGER NOT NULL CHECK (round_number >= 1),
    name VARCHAR(150) NOT NULL,
    round_type VARCHAR(100) NOT NULL,
    duration_minutes INTEGER CHECK (duration_minutes > 0 AND duration_minutes <= 1440),
    difficulty VARCHAR(20) CHECK (difficulty IN ('EASY','MEDIUM','HARD')),
    description TEXT,
    CONSTRAINT uq_placement_round_number UNIQUE (role_id, round_number)
);

CREATE TABLE placement_records (
    id BIGSERIAL PRIMARY KEY,
    role_id BIGINT NOT NULL UNIQUE REFERENCES placement_job_roles(id) ON DELETE CASCADE,
    applied_count INTEGER NOT NULL CHECK (applied_count >= 0),
    shortlisted_count INTEGER NOT NULL CHECK (shortlisted_count >= 0),
    selected_count INTEGER NOT NULL CHECK (selected_count >= 0),
    CONSTRAINT ck_placement_record_counts CHECK (selected_count <= shortlisted_count AND shortlisted_count <= applied_count)
);
