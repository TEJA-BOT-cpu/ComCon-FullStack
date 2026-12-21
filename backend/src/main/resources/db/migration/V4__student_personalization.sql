-- Academic data is private and belongs to the signed-in account.
CREATE TABLE student_profiles (
    user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    branch VARCHAR(100),
    graduation_year INTEGER CHECK (graduation_year BETWEEN 1990 AND 2100),
    cgpa NUMERIC(4,2) CHECK (cgpa BETWEEN 0 AND 10),
    percentage NUMERIC(5,2) CHECK (percentage BETWEEN 0 AND 100),
    active_backlogs INTEGER CHECK (active_backlogs >= 0)
);

CREATE TABLE student_skills (
    user_id BIGINT NOT NULL REFERENCES student_profiles(user_id) ON DELETE CASCADE,
    skill VARCHAR(100) NOT NULL,
    PRIMARY KEY (user_id, skill)
);

CREATE TABLE saved_companies (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    company_id BIGINT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, company_id)
);
CREATE INDEX idx_saved_companies_company ON saved_companies(company_id);
