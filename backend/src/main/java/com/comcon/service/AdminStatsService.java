package com.comcon.service;

import com.comcon.dto.AdminDashboardStatsResponse;
import com.comcon.dto.AlumniExperienceResponse;
import com.comcon.dto.CompanyResponse;
import com.comcon.entity.Role;
import com.comcon.repo.AlumniExperienceRepository;
import com.comcon.repo.CompanyRepository;
import com.comcon.repo.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminStatsService {

    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final AlumniExperienceRepository alumniExperienceRepository;

    public AdminStatsService(
        CompanyRepository companyRepository,
        UserRepository userRepository,
        AlumniExperienceRepository alumniExperienceRepository
    ) {
        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
        this.alumniExperienceRepository = alumniExperienceRepository;
    }

    @Transactional(readOnly = true)
    public AdminDashboardStatsResponse getDashboardStats() {
        long totalCompanies = companyRepository.count();
        long totalUsers = userRepository.count();
        long totalExperiences = alumniExperienceRepository.count();
        long totalAdmins = userRepository.countByRole(Role.ADMIN);

        List<CompanyResponse> recentCompanies = companyRepository.findTop5ByOrderByCreatedAtDesc().stream()
            .map(c -> CompanyResponse.from(c, alumniExperienceRepository.countByCompanyId(c.getId())))
            .toList();

        List<AlumniExperienceResponse> recentExperiences = alumniExperienceRepository.findTop5ByOrderByCreatedAtDesc().stream()
            .map(AlumniExperienceResponse::from)
            .toList();

        return new AdminDashboardStatsResponse(
            totalCompanies,
            totalUsers,
            totalExperiences,
            totalAdmins,
            recentCompanies,
            recentExperiences
        );
    }
}
