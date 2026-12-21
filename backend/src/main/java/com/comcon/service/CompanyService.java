package com.comcon.service;

import com.comcon.dto.CompanyRequest;
import com.comcon.dto.CompanyResponse;
import com.comcon.entity.Company;
import com.comcon.exception.ConflictException;
import com.comcon.exception.ResourceNotFoundException;
import com.comcon.repo.AlumniExperienceRepository;
import com.comcon.repo.CompanyRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CompanyService {

    private final CompanyRepository companyRepository;
    private final CompanyLogoService companyLogoService;
    private final AlumniExperienceRepository alumniExperienceRepository;

    public CompanyService(
        CompanyRepository companyRepository,
        AlumniExperienceRepository alumniExperienceRepository,
        CompanyLogoService companyLogoService
    ) {
        this.companyRepository = companyRepository;
        this.companyLogoService = companyLogoService;
        this.alumniExperienceRepository = alumniExperienceRepository;
    }

    @Transactional(readOnly = true)
    public List<CompanyResponse> listCompanies(String query, String industry, Boolean featured) {
        String normalizedQuery = normalizeBlank(query);
        String normalizedIndustry = normalizeBlank(industry);

        List<Company> companies = (normalizedQuery == null && normalizedIndustry == null && featured == null)
            ? companyRepository.findAllByOrderByFeaturedDescCreatedAtDesc()
            : companyRepository.searchCompanies(normalizedQuery, normalizedIndustry, featured);

        var uploadedIds = companyLogoService.uploadedLogoIds(companies.stream().map(Company::getId).toList());
        return companies.stream()
            .map(c -> CompanyResponse.from(c, alumniExperienceRepository.countByCompanyId(c.getId()), uploadedIds.contains(c.getId())))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<String> listIndustries() {
        return companyRepository.findDistinctIndustries();
    }

    @Transactional(readOnly = true)
    public CompanyResponse getCompany(Long id) {
        Company company = companyRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Company not found with id: " + id));
        long count = alumniExperienceRepository.countByCompanyId(company.getId());
        return CompanyResponse.from(company, count, companyLogoService.hasLogo(id));
    }

    @Transactional
    public CompanyResponse createCompany(CompanyRequest request) {
        String trimmedName = request.name().trim();
        if (companyRepository.findByNameIgnoreCase(trimmedName).isPresent()) {
            throw new ConflictException("A company with the name '" + trimmedName + "' already exists.");
        }

        Company company = new Company();
        applyRequest(company, request, trimmedName);
        Company saved = companyRepository.save(company);
        return CompanyResponse.from(saved, 0L, false);
    }

    @Transactional
    public CompanyResponse updateCompany(Long id, CompanyRequest request) {
        Company company = companyRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Company not found with id: " + id));

        String trimmedName = request.name().trim();
        if (companyRepository.existsByNameIgnoreCaseAndIdNot(trimmedName, id)) {
            throw new ConflictException("Another company with the name '" + trimmedName + "' already exists.");
        }

        applyRequest(company, request, trimmedName);
        Company saved = companyRepository.save(company);
        long count = alumniExperienceRepository.countByCompanyId(saved.getId());
        return CompanyResponse.from(saved, count, companyLogoService.hasLogo(id));
    }

    @Transactional
    public void deleteCompany(Long id) {
        Company company = companyRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Company not found with id: " + id));
        companyRepository.delete(company);
    }

    private void applyRequest(Company company, CompanyRequest req, String trimmedName) {
        company.setName(trimmedName);
        company.setLogoUrl(normalizeBlank(req.logoUrl()));
        company.setIndustry(req.industry().trim());
        company.setHeadquarters(req.headquarters().trim());
        company.setWebsite(normalizeBlank(req.website()));
        company.setDescription(req.description().trim());
        company.setJobRoles(normalizeBlank(req.jobRoles()));
        company.setRecruitmentProcess(normalizeBlank(req.recruitmentProcess()));
        company.setEligibilityCriteria(normalizeBlank(req.eligibilityCriteria()));
        company.setRequiredSkills(normalizeBlank(req.requiredSkills()));
        company.setPreparationInfo(normalizeBlank(req.preparationInfo()));
        company.setSalaryInfo(normalizeBlank(req.salaryInfo()));
        company.setFeatured(Boolean.TRUE.equals(req.featured()));
    }

    private String normalizeBlank(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
