package com.comcon.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "placement_recruitment_rounds", uniqueConstraints = @UniqueConstraint(
    name = "uq_placement_round_number", columnNames = {"role_id", "round_number"}))
public class RecruitmentRound {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "role_id", nullable = false)
    private JobRole role;

    @Column(name = "round_number", nullable = false)
    private int roundNumber;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(name = "round_type", nullable = false, length = 100)
    private String roundType;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private InterviewDifficulty difficulty;

    @Column(columnDefinition = "TEXT")
    private String description;

    protected RecruitmentRound() {}

    public RecruitmentRound(JobRole role, int roundNumber, String name, String roundType,
                            Integer durationMinutes, InterviewDifficulty difficulty, String description) {
        this.role = role;
        this.roundNumber = roundNumber;
        this.name = name;
        this.roundType = roundType;
        this.durationMinutes = durationMinutes;
        this.difficulty = difficulty;
        this.description = description;
    }

    public int getRoundNumber() { return roundNumber; }
    public String getName() { return name; }
    public String getRoundType() { return roundType; }
    public Integer getDurationMinutes() { return durationMinutes; }
    public InterviewDifficulty getDifficulty() { return difficulty; }
    public String getDescription() { return description; }
}
