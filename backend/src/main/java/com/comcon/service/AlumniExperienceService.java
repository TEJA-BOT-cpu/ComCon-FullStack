package com.comcon.service;

import com.comcon.dto.AlumniExperienceResponse;
import com.comcon.dto.CreateAlumniExperienceRequest;
import com.comcon.entity.AlumniExperience;
import com.comcon.entity.Company;
import com.comcon.entity.User;
import com.comcon.exception.ResourceNotFoundException;
import com.comcon.repo.AlumniExperienceRepository;
import com.comcon.repo.CompanyRepository;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AlumniExperienceService {

    private final AlumniExperienceRepository alumniExperienceRepository;
    private final CompanyRepository companyRepository;
    private final UserService userService;

    public AlumniExperienceService(
        AlumniExperienceRepository alumniExperienceRepository,
        CompanyRepository companyRepository,
        UserService userService
    ) {
        this.alumniExperienceRepository = alumniExperienceRepository;
        this.companyRepository = companyRepository;
        this.userService = userService;
    }

    @Transactional(readOnly = true)
    public List<AlumniExperienceResponse> getExperiencesForCompany(Long companyId) {
        if (!companyRepository.existsById(companyId)) {
            throw new ResourceNotFoundException("Company not found with id: " + companyId);
        }
        return alumniExperienceRepository.findByCompanyIdOrderByCreatedAtDesc(companyId).stream()
            .map(AlumniExperienceResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<AlumniExperienceResponse> getMyExperiences(Authentication authentication) {
        User currentUser = userService.resolveAuthenticatedUser(authentication);
        return alumniExperienceRepository.findByUserIdOrderByCreatedAtDesc(currentUser.getId()).stream()
            .map(AlumniExperienceResponse::from)
            .toList();
    }

    @Transactional
    public AlumniExperienceResponse createExperience(
        Long companyId,
        CreateAlumniExperienceRequest request,
        Authentication authentication
    ) {
        User authenticatedUser = userService.resolveAuthenticatedUser(authentication);
        Company company = companyRepository.findById(companyId)
            .orElseThrow(() -> new ResourceNotFoundException("Company not found with id: " + companyId));

        AlumniExperience experience = new AlumniExperience();
        experience.setCompany(company);
        experience.setUser(authenticatedUser);
        // Bind authorName strictly to the authenticated user to prevent user impersonation
        experience.setAuthorName(authenticatedUser.getName());
        experience.setGraduationYear(request.graduationYear());
        experience.setDepartment(request.department().trim());
        experience.setJobRole(request.jobRole().trim());
        experience.setPlacementYear(request.placementYear());
        experience.setInterviewDifficulty(request.interviewDifficulty());
        experience.setRecruitmentProcess(request.recruitmentProcess().trim());
        experience.setInterviewQuestions(normalizeBlank(request.interviewQuestions()));
        experience.setPreparationStrategy(normalizeBlank(request.preparationStrategy()));
        experience.setOverallExperience(request.overallExperience().trim());
        experience.setAdviceForStudents(normalizeBlank(request.adviceForStudents()));
        experience.setRating(request.rating());
        // Automatic publication / verification controlled solely by the backend
        experience.setVerified(true);

        AlumniExperience saved = alumniExperienceRepository.save(experience);
        return AlumniExperienceResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<AlumniExperienceResponse> getAllExperiencesForAdmin() {
        return alumniExperienceRepository.findAllByOrderByCreatedAtDesc().stream()
            .map(AlumniExperienceResponse::from)
            .toList();
    }

    @Transactional
    public void deleteExperience(Long experienceId) {
        AlumniExperience experience = alumniExperienceRepository.findById(experienceId)
            .orElseThrow(() -> new ResourceNotFoundException("Alumni experience not found with id: " + experienceId));
        alumniExperienceRepository.delete(experience);
    }

    private String normalizeBlank(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
