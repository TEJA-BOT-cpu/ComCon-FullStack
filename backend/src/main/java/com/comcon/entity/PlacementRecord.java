package com.comcon.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "placement_records")
public class PlacementRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "role_id", nullable = false, unique = true)
    private JobRole role;

    @Column(name = "applied_count", nullable = false)
    private int appliedCount;

    @Column(name = "shortlisted_count", nullable = false)
    private int shortlistedCount;

    @Column(name = "selected_count", nullable = false)
    private int selectedCount;

    protected PlacementRecord() {}

    public PlacementRecord(JobRole role, int appliedCount, int shortlistedCount, int selectedCount) {
        this.role = role;
        this.appliedCount = appliedCount;
        this.shortlistedCount = shortlistedCount;
        this.selectedCount = selectedCount;
    }

    public int getAppliedCount() { return appliedCount; }
    public int getShortlistedCount() { return shortlistedCount; }
    public int getSelectedCount() { return selectedCount; }
}
