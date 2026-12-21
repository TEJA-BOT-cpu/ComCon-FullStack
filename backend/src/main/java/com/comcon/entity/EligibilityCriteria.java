package com.comcon.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "placement_eligibility")
public class EligibilityCriteria {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "role_id", nullable = false, unique = true)
    private JobRole role;

    @Column(name = "minimum_cgpa", precision = 4, scale = 2)
    private BigDecimal minimumCgpa;

    @Column(name = "graduation_year")
    private Integer graduationYear;

    @Column(name = "max_active_backlogs")
    private Integer maxActiveBacklogs;

    @Column(name = "minimum_percentage", precision = 5, scale = 2)
    private BigDecimal minimumPercentage;

    @Column(name = "additional_requirements", columnDefinition = "TEXT")
    private String additionalRequirements;

    @ElementCollection
    @CollectionTable(name = "placement_eligible_branches", joinColumns = @JoinColumn(name = "eligibility_id"))
    @Column(name = "branch", nullable = false, length = 100)
    private Set<String> branches = new LinkedHashSet<>();

    protected EligibilityCriteria() {}

    public EligibilityCriteria(JobRole role, BigDecimal minimumCgpa, Integer graduationYear,
                               Integer maxActiveBacklogs, BigDecimal minimumPercentage,
                               String additionalRequirements, Set<String> branches) {
        this.role = role;
        this.minimumCgpa = minimumCgpa;
        this.graduationYear = graduationYear;
        this.maxActiveBacklogs = maxActiveBacklogs;
        this.minimumPercentage = minimumPercentage;
        this.additionalRequirements = additionalRequirements;
        this.branches.addAll(branches);
    }

    public BigDecimal getMinimumCgpa() { return minimumCgpa; }
    public Integer getGraduationYear() { return graduationYear; }
    public Integer getMaxActiveBacklogs() { return maxActiveBacklogs; }
    public BigDecimal getMinimumPercentage() { return minimumPercentage; }
    public String getAdditionalRequirements() { return additionalRequirements; }
    public Set<String> getBranches() { return branches; }
}
