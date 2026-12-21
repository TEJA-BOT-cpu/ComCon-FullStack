package com.comcon.repo;

import com.comcon.entity.PlacementDrive;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlacementDriveRepository extends JpaRepository<PlacementDrive, Long> {
    List<PlacementDrive> findByCompanyIdOrderByPlacementYearDescIdDesc(Long companyId);
    Optional<PlacementDrive> findByIdAndCompanyId(Long id, Long companyId);
}
