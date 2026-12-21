package com.comcon.service;

import com.comcon.dto.SavedCompanyResponse;
import com.comcon.dto.StudentProfile;
import com.comcon.exception.BadRequestException;
import com.comcon.exception.ResourceNotFoundException;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StudentPersonalizationService {
    private final NamedParameterJdbcTemplate jdbc;

    public StudentPersonalizationService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public StudentProfile getProfile(Long userId) {
        var key = Map.of("user", userId);
        var skills = jdbc.queryForList(
            "SELECT skill FROM student_skills WHERE user_id = :user ORDER BY LOWER(skill), skill",
            key, String.class);
        return jdbc.query("""
            SELECT branch, graduation_year, cgpa, percentage, active_backlogs
            FROM student_profiles WHERE user_id = :user
            """, key, (rs, row) -> new StudentProfile(rs.getString("branch"),
                rs.getObject("graduation_year", Integer.class), rs.getBigDecimal("cgpa"),
                rs.getBigDecimal("percentage"), rs.getObject("active_backlogs", Integer.class), skills))
            .stream().findFirst().orElseGet(StudentProfile::empty);
    }

    @Transactional
    public StudentProfile saveProfile(Long userId, StudentProfile request) {
        StudentProfile profile = validate(request);
        lockUser(userId);
        var params = new MapSqlParameterSource("user", userId)
            .addValue("branch", profile.branch()).addValue("year", profile.graduationYear())
            .addValue("cgpa", profile.cgpa()).addValue("percentage", profile.percentage())
            .addValue("backlogs", profile.activeBacklogs());
        if (jdbc.update("""
            UPDATE student_profiles SET branch=:branch, graduation_year=:year, cgpa=:cgpa,
                percentage=:percentage, active_backlogs=:backlogs WHERE user_id=:user
            """, params) == 0) {
            jdbc.update("""
                INSERT INTO student_profiles(user_id, branch, graduation_year, cgpa, percentage, active_backlogs)
                VALUES (:user,:branch,:year,:cgpa,:percentage,:backlogs)
                """, params);
        }
        jdbc.update("DELETE FROM student_skills WHERE user_id = :user", Map.of("user", userId));
        for (String skill : profile.skills()) {
            jdbc.update("INSERT INTO student_skills(user_id, skill) VALUES (:user, :skill)",
                Map.of("user", userId, "skill", skill));
        }
        return getProfile(userId);
    }

    @Transactional
    public void clearProfile(Long userId) {
        lockUser(userId);
        jdbc.update("DELETE FROM student_profiles WHERE user_id = :user", Map.of("user", userId));
    }

    @Transactional(readOnly = true)
    public List<SavedCompanyResponse> savedCompanies(Long userId) {
        return jdbc.query("""
            SELECT c.id, c.name, c.industry, c.headquarters, c.logo_url,
                   CASE WHEN l.company_id IS NULL THEN FALSE ELSE TRUE END AS has_logo
            FROM saved_companies s JOIN companies c ON c.id=s.company_id
            LEFT JOIN company_logos l ON l.company_id=c.id
            WHERE s.user_id=:user ORDER BY LOWER(c.name), c.id
            """, Map.of("user", userId), (rs,row) -> new SavedCompanyResponse(
                rs.getLong("id"), rs.getString("name"), rs.getString("industry"), rs.getString("headquarters"),
                rs.getString("logo_url"), rs.getBoolean("has_logo")));
    }

    @Transactional(readOnly = true)
    public boolean isSaved(Long userId, Long companyId) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM saved_companies WHERE user_id=:user AND company_id=:company",
            keys(userId, companyId), Long.class) > 0;
    }

    @Transactional
    public void saveCompany(Long userId, Long companyId) {
        lockUser(userId);
        if (jdbc.queryForList("SELECT id FROM companies WHERE id=:company FOR UPDATE",
            Map.of("company", companyId), Long.class).isEmpty()) {
            throw new ResourceNotFoundException("Company not found.");
        }
        if (!isSaved(userId, companyId)) {
            jdbc.update("INSERT INTO saved_companies(user_id, company_id) VALUES (:user,:company)", keys(userId, companyId));
        }
    }

    @Transactional
    public void removeCompany(Long userId, Long companyId) {
        lockUser(userId);
        jdbc.update("DELETE FROM saved_companies WHERE user_id=:user AND company_id=:company", keys(userId, companyId));
    }

    private void lockUser(Long id) {
        // A common account-row lock makes concurrent PUT/delete operations idempotent.
        if (jdbc.queryForList("SELECT id FROM users WHERE id=:user FOR UPDATE", Map.of("user", id), Long.class).isEmpty()) {
            throw new ResourceNotFoundException("User account not found.");
        }
    }

    private static Map<String, Long> keys(Long userId, Long companyId) {
        return Map.of("user", userId, "company", companyId);
    }

    static StudentProfile validate(StudentProfile p) {
        if (p == null) throw new BadRequestException("Provide your academic profile.");
        String branch = p.branch() == null || p.branch().isBlank() ? null : p.branch().trim();
        if (branch != null && branch.length() > 100) throw new BadRequestException("Branch must be at most 100 characters.");
        if (p.graduationYear() != null && (p.graduationYear() < 1990 || p.graduationYear() > 2100)) {
            throw new BadRequestException("Graduation year must be between 1990 and 2100.");
        }
        decimal(p.cgpa(), BigDecimal.TEN, "CGPA");
        decimal(p.percentage(), new BigDecimal("100"), "Percentage");
        if (p.activeBacklogs() != null && p.activeBacklogs() < 0) throw new BadRequestException("Active backlogs cannot be negative.");
        Map<String,String> skills = new LinkedHashMap<>();
        if (p.skills() != null) {
            if (p.skills().size() > 50) throw new BadRequestException("Enter at most 50 skill entries.");
            for (String raw : p.skills()) {
                if (raw == null || raw.isBlank()) continue;
                String skill = raw.trim();
                if (skill.length() > 100) throw new BadRequestException("Each skill must be at most 100 characters.");
                skills.putIfAbsent(skill.toLowerCase(Locale.ROOT), skill);
            }
        }
        if (skills.size() > 30) throw new BadRequestException("Enter at most 30 distinct skills.");
        return new StudentProfile(branch, p.graduationYear(), p.cgpa(), p.percentage(), p.activeBacklogs(), List.copyOf(skills.values()));
    }

    private static void decimal(BigDecimal value, BigDecimal max, String name) {
        if (value != null && (value.signum() < 0 || value.compareTo(max) > 0 || value.stripTrailingZeros().scale() > 2)) {
            throw new BadRequestException(name + " must be between 0 and " + max + " with at most two decimal places.");
        }
    }
}
