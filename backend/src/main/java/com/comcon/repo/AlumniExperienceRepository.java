package com.comcon.repo;

import com.comcon.entity.AlumniExperience;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AlumniExperienceRepository extends JpaRepository<AlumniExperience, Long> {

    @EntityGraph(attributePaths = {"company", "user"})
    List<AlumniExperience> findByCompanyIdOrderByCreatedAtDesc(Long companyId);

    @EntityGraph(attributePaths = {"company", "user"})
    List<AlumniExperience> findByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = {"company", "user"})
    List<AlumniExperience> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"company", "user"})
    List<AlumniExperience> findTop5ByOrderByCreatedAtDesc();

    long countByCompanyId(Long companyId);
}
