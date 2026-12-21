package com.comcon.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "alumni_experiences")
public class AlumniExperience {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "author_name", nullable = false, length = 150)
    private String authorName;

    @Column(name = "graduation_year", nullable = false)
    private Integer graduationYear;

    @Column(nullable = false, length = 120)
    private String department;

    @Column(name = "job_role", nullable = false, length = 150)
    private String jobRole;

    @Column(name = "placement_year", nullable = false)
    private Integer placementYear;

    @Enumerated(EnumType.STRING)
    @Column(name = "interview_difficulty", nullable = false, length = 20)
    private InterviewDifficulty interviewDifficulty;

    @Column(name = "recruitment_process", nullable = false, columnDefinition = "TEXT")
    private String recruitmentProcess;

    @Column(name = "interview_questions", columnDefinition = "TEXT")
    private String interviewQuestions;

    @Column(name = "preparation_strategy", columnDefinition = "TEXT")
    private String preparationStrategy;

    @Column(name = "overall_experience", nullable = false, columnDefinition = "TEXT")
    private String overallExperience;

    @Column(name = "advice_for_students", columnDefinition = "TEXT")
    private String adviceForStudents;

    @Column(nullable = false)
    private Integer rating;

    @Column(nullable = false)
    private boolean verified = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Company getCompany() {
        return company;
    }

    public void setCompany(Company company) {
        this.company = company;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getAuthorName() {
        return authorName;
    }

    public void setAuthorName(String authorName) {
        this.authorName = authorName;
    }

    public Integer getGraduationYear() {
        return graduationYear;
    }

    public void setGraduationYear(Integer graduationYear) {
        this.graduationYear = graduationYear;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public String getJobRole() {
        return jobRole;
    }

    public void setJobRole(String jobRole) {
        this.jobRole = jobRole;
    }

    public Integer getPlacementYear() {
        return placementYear;
    }

    public void setPlacementYear(Integer placementYear) {
        this.placementYear = placementYear;
    }

    public InterviewDifficulty getInterviewDifficulty() {
        return interviewDifficulty;
    }

    public void setInterviewDifficulty(InterviewDifficulty interviewDifficulty) {
        this.interviewDifficulty = interviewDifficulty;
    }

    public String getRecruitmentProcess() {
        return recruitmentProcess;
    }

    public void setRecruitmentProcess(String recruitmentProcess) {
        this.recruitmentProcess = recruitmentProcess;
    }

    public String getInterviewQuestions() {
        return interviewQuestions;
    }

    public void setInterviewQuestions(String interviewQuestions) {
        this.interviewQuestions = interviewQuestions;
    }

    public String getPreparationStrategy() {
        return preparationStrategy;
    }

    public void setPreparationStrategy(String preparationStrategy) {
        this.preparationStrategy = preparationStrategy;
    }

    public String getOverallExperience() {
        return overallExperience;
    }

    public void setOverallExperience(String overallExperience) {
        this.overallExperience = overallExperience;
    }

    public String getAdviceForStudents() {
        return adviceForStudents;
    }

    public void setAdviceForStudents(String adviceForStudents) {
        this.adviceForStudents = adviceForStudents;
    }

    public Integer getRating() {
        return rating;
    }

    public void setRating(Integer rating) {
        this.rating = rating;
    }

    public boolean isVerified() {
        return verified;
    }

    public void setVerified(boolean verified) {
        this.verified = verified;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
