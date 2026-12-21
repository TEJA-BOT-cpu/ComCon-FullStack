package com.comcon.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "placement_drives")
public class PlacementDrive {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Column(name = "placement_year", nullable = false)
    private int placementYear;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "drive_date")
    private LocalDate driveDate;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @OneToMany(mappedBy = "drive", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<JobRole> roles = new ArrayList<>();

    protected PlacementDrive() {}

    public PlacementDrive(Company company) {
        this.company = company;
    }

    public void update(int placementYear, String title, LocalDate driveDate, String notes) {
        this.placementYear = placementYear;
        this.title = title;
        this.driveDate = driveDate;
        this.notes = notes;
    }

    public void clearRoles() { roles.clear(); }

    public void addRole(JobRole role) { roles.add(role); }

    public Long getId() { return id; }
    public Company getCompany() { return company; }
    public int getPlacementYear() { return placementYear; }
    public String getTitle() { return title; }
    public LocalDate getDriveDate() { return driveDate; }
    public String getNotes() { return notes; }
    public List<JobRole> getRoles() { return roles; }
}
