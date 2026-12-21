package com.comcon.service;

import com.comcon.dto.CompanyProfileRequest;
import com.comcon.dto.CompanyProfileResponse;
import com.comcon.dto.PlacementDriveRequest;
import com.comcon.dto.PlacementDriveResponse;
import com.comcon.entity.*;
import com.comcon.exception.BadRequestException;
import com.comcon.exception.ResourceNotFoundException;
import com.comcon.repo.CompanyRepository;
import com.comcon.repo.PlacementDriveRepository;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PlacementDriveService {
    private final CompanyRepository companies;
    private final PlacementDriveRepository drives;

    public PlacementDriveService(CompanyRepository companies, PlacementDriveRepository drives) {
        this.companies = companies;
        this.drives = drives;
    }

    @Transactional(readOnly = true)
    public CompanyProfileResponse getProfile(Long companyId) {
        return CompanyProfileResponse.from(company(companyId));
    }

    @Transactional
    public CompanyProfileResponse updateProfile(Long companyId, CompanyProfileRequest request) {
        Company company = company(companyId);
        company.setFoundedYear(request.foundedYear());
        company.setCompanySize(blankToNull(request.companySize()));
        company.setCareersUrl(blankToNull(request.careersUrl()));
        return CompanyProfileResponse.from(company);
    }

    @Transactional(readOnly = true)
    public List<PlacementDriveResponse> list(Long companyId) {
        company(companyId);
        return drives.findByCompanyIdOrderByPlacementYearDescIdDesc(companyId)
            .stream().map(PlacementDriveResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public PlacementDriveResponse get(Long companyId, Long driveId) {
        return PlacementDriveResponse.from(drive(companyId, driveId));
    }

    @Transactional
    public PlacementDriveResponse create(Long companyId, PlacementDriveRequest request) {
        validateRelations(request);
        PlacementDrive drive = new PlacementDrive(company(companyId));
        populate(drive, request);
        return PlacementDriveResponse.from(drives.saveAndFlush(drive));
    }

    @Transactional
    public PlacementDriveResponse update(Long companyId, Long driveId, PlacementDriveRequest request) {
        validateRelations(request);
        PlacementDrive drive = drive(companyId, driveId);
        // PUT replaces this drive's nested roles only. Flush orphan removals before inserting
        // new rows so the per-drive role-order uniqueness constraint cannot conflict.
        drive.clearRoles();
        drives.flush();
        populate(drive, request);
        return PlacementDriveResponse.from(drives.saveAndFlush(drive));
    }

    @Transactional
    public void delete(Long companyId, Long driveId) {
        drives.delete(drive(companyId, driveId));
    }

    private Company company(Long id) {
        return companies.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Company not found with id: " + id));
    }

    private PlacementDrive drive(Long companyId, Long driveId) {
        return drives.findByIdAndCompanyId(driveId, companyId)
            .orElseThrow(() -> new ResourceNotFoundException("Placement drive not found for this company: " + driveId));
    }

    private void validateRelations(PlacementDriveRequest request) {
        for (PlacementDriveRequest.RoleRequest role : request.roles()) {
            if (role.annualCtcInr() != null && role.annualBaseSalaryInr() != null
                && role.annualBaseSalaryInr().compareTo(role.annualCtcInr()) > 0) {
                throw new BadRequestException("Annual base salary cannot exceed annual CTC for " + role.title());
            }
            var record = role.placementRecord();
            if (record != null && (record.selectedCount() > record.shortlistedCount()
                || record.shortlistedCount() > record.appliedCount())) {
                throw new BadRequestException("Placement counts must satisfy selected <= shortlisted <= applied for " + role.title());
            }
        }
    }

    private void populate(PlacementDrive drive, PlacementDriveRequest request) {
        drive.update(request.placementYear(), request.title().trim(), request.driveDate(), blankToNull(request.notes()));
        int rolePosition = 1;
        for (var input : request.roles()) {
            JobRole role = new JobRole(drive, rolePosition++, input.title().trim(), input.employmentType(),
                blankToNull(input.location()), blankToNull(input.description()), input.annualCtcInr(),
                input.annualBaseSalaryInr(), input.joiningBonusInr(), input.monthlyStipendInr(),
                blankToNull(input.preparationGuidance()), normalizedSet(input.skills()));

            var e = input.eligibility();
            if (e != null) {
                role.setEligibility(new EligibilityCriteria(role, e.minimumCgpa(), e.graduationYear(),
                    e.maxActiveBacklogs(), e.minimumPercentage(), blankToNull(e.additionalRequirements()),
                    normalizedSet(e.branches())));
            }

            if (input.rounds() != null) {
                int number = 1;
                for (var r : input.rounds()) {
                    role.addRound(new RecruitmentRound(role, number++, r.name().trim(), r.roundType().trim(),
                        r.durationMinutes(), r.difficulty(), blankToNull(r.description())));
                }
            }

            var record = input.placementRecord();
            if (record != null) {
                role.setPlacementRecord(new PlacementRecord(role, record.appliedCount(), record.shortlistedCount(),
                    record.selectedCount()));
            }
            drive.addRole(role);
        }
    }

    private static String blankToNull(String input) {
        if (input == null) return null;
        String trimmed = input.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static Set<String> normalizedSet(List<String> input) {
        Set<String> result = new LinkedHashSet<>();
        if (input != null) {
            input.forEach(value -> result.add(value.trim()));
        }
        return result;
    }
}
