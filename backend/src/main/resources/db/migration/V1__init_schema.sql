-- ComCon PostgreSQL Initial Schema
-- Non-destructive baseline migration managed by Flyway

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    profile_image VARCHAR(1024),
    role VARCHAR(20) NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
    google_sub VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_users_email UNIQUE (email)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_lower ON users (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

CREATE TABLE IF NOT EXISTS companies (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    logo_url VARCHAR(1024),
    industry VARCHAR(150) NOT NULL,
    headquarters VARCHAR(200) NOT NULL,
    website VARCHAR(500),
    description TEXT NOT NULL,
    job_roles TEXT,
    recruitment_process TEXT,
    eligibility_criteria TEXT,
    required_skills TEXT,
    preparation_info TEXT,
    salary_info VARCHAR(255),
    featured BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_companies_name_lower ON companies (LOWER(name));
CREATE INDEX IF NOT EXISTS idx_companies_industry ON companies (industry);
CREATE INDEX IF NOT EXISTS idx_companies_featured ON companies (featured);
CREATE INDEX IF NOT EXISTS idx_companies_created_at ON companies (created_at DESC);

CREATE TABLE IF NOT EXISTS alumni_experiences (
    id BIGSERIAL PRIMARY KEY,
    company_id BIGINT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    author_name VARCHAR(150) NOT NULL,
    graduation_year INT NOT NULL CHECK (graduation_year BETWEEN 1990 AND 2100),
    department VARCHAR(120) NOT NULL,
    job_role VARCHAR(150) NOT NULL,
    placement_year INT NOT NULL CHECK (placement_year BETWEEN 1990 AND 2100),
    interview_difficulty VARCHAR(20) NOT NULL CHECK (interview_difficulty IN ('EASY', 'MEDIUM', 'HARD')),
    recruitment_process TEXT NOT NULL,
    interview_questions TEXT,
    preparation_strategy TEXT,
    overall_experience TEXT NOT NULL,
    advice_for_students TEXT,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    verified BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_alumni_company_id ON alumni_experiences (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alumni_user_id ON alumni_experiences (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alumni_created_at ON alumni_experiences (created_at DESC);
