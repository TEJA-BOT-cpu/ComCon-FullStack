package com.comcon.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "placement_job_roles", uniqueConstraints = @UniqueConstraint(
    name = "uq_placement_role_order", columnNames = {"drive_id", "role_order"}))
public class JobRole {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "drive_id", nullable = false)
    private PlacementDrive drive;

    @Column(name = "role_order", nullable = false)
    private int position;

    @Column(nullable = false, length = 150)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(name = "employment_type", nullable = false, length = 30)
    private EmploymentType employmentType;

    @Column(length = 200)
    private String location;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "annual_ctc_inr", precision = 12, scale = 2)
    private BigDecimal annualCtcInr;

    @Column(name = "annual_base_salary_inr", precision = 12, scale = 2)
    private BigDecimal annualBaseSalaryInr;

    @Column(name = "joining_bonus_inr", precision = 12, scale = 2)
    private BigDecimal joiningBonusInr;

    @Column(name = "monthly_stipend_inr", precision = 12, scale = 2)
    private BigDecimal monthlyStipendInr;

    @Column(name = "preparation_guidance", columnDefinition = "TEXT")
    private String preparationGuidance;

    @ElementCollection
    @CollectionTable(name = "placement_role_skills", joinColumns = @JoinColumn(name = "role_id"))
    @Column(name = "skill", nullable = false, length = 100)
    private Set<String> skills = new LinkedHashSet<>();

    @OneToOne(mappedBy = "role", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private EligibilityCriteria eligibility;

    @OneToMany(mappedBy = "role", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("roundNumber ASC")
    private List<RecruitmentRound> rounds = new ArrayList<>();

    @OneToOne(mappedBy = "role", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private PlacementRecord placementRecord;

    protected JobRole() {}

    public JobRole(PlacementDrive drive, int position, String title, EmploymentType employmentType,
                   String location, String description, BigDecimal annualCtcInr, BigDecimal annualBaseSalaryInr,
                   BigDecimal joiningBonusInr, BigDecimal monthlyStipendInr, String preparationGuidance,
                   Set<String> skills) {
        this.drive = drive;
        this.position = position;
        this.title = title;
        this.employmentType = employmentType;
        this.location = location;
        this.description = description;
        this.annualCtcInr = annualCtcInr;
        this.annualBaseSalaryInr = annualBaseSalaryInr;
        this.joiningBonusInr = joiningBonusInr;
        this.monthlyStipendInr = monthlyStipendInr;
        this.preparationGuidance = preparationGuidance;
        this.skills.addAll(skills);
    }

    public void setEligibility(EligibilityCriteria eligibility) { this.eligibility = eligibility; }
    public void addRound(RecruitmentRound round) { rounds.add(round); }
    public void setPlacementRecord(PlacementRecord record) { this.placementRecord = record; }

    public Long getId() { return id; }
    public int getPosition() { return position; }
    public String getTitle() { return title; }
    public EmploymentType getEmploymentType() { return employmentType; }
    public String getLocation() { return location; }
    public String getDescription() { return description; }
    public BigDecimal getAnnualCtcInr() { return annualCtcInr; }
    public BigDecimal getAnnualBaseSalaryInr() { return annualBaseSalaryInr; }
    public BigDecimal getJoiningBonusInr() { return joiningBonusInr; }
    public BigDecimal getMonthlyStipendInr() { return monthlyStipendInr; }
    public String getPreparationGuidance() { return preparationGuidance; }
    public Set<String> getSkills() { return skills; }
    public EligibilityCriteria getEligibility() { return eligibility; }
    public List<RecruitmentRound> getRounds() { return rounds; }
    public PlacementRecord getPlacementRecord() { return placementRecord; }
}
