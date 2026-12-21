package com.comcon.repo;

import com.comcon.entity.Company;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CompanyRepository extends JpaRepository<Company, Long> {

    Optional<Company> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    List<Company> findTop5ByOrderByCreatedAtDesc();

    List<Company> findAllByOrderByFeaturedDescCreatedAtDesc();

    @Query("""
        SELECT c FROM Company c
        WHERE (:query IS NULL OR :query = '' OR
               LOWER(c.name) LIKE LOWER(CONCAT('%', :query, '%')) OR
               LOWER(c.industry) LIKE LOWER(CONCAT('%', :query, '%')) OR
               LOWER(c.headquarters) LIKE LOWER(CONCAT('%', :query, '%')) OR
               LOWER(COALESCE(c.requiredSkills, '')) LIKE LOWER(CONCAT('%', :query, '%')) OR
               LOWER(COALESCE(c.jobRoles, '')) LIKE LOWER(CONCAT('%', :query, '%')))
          AND (:industry IS NULL OR :industry = '' OR LOWER(c.industry) = LOWER(:industry))
          AND (:featured IS NULL OR c.featured = :featured)
        ORDER BY c.featured DESC, c.createdAt DESC
        """)
    List<Company> searchCompanies(
        @Param("query") String query,
        @Param("industry") String industry,
        @Param("featured") Boolean featured
    );

    @Query("SELECT DISTINCT c.industry FROM Company c ORDER BY c.industry ASC")
    List<String> findDistinctIndustries();
}
