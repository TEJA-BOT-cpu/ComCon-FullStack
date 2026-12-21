package com.comcon.repo;

import com.comcon.entity.PlacementDrive;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PlacementDriveRepository extends JpaRepository<PlacementDrive, Long> {
    List<PlacementDrive> findByCompanyIdOrderByPlacementYearDescIdDesc(Long companyId);
    Optional<PlacementDrive> findByIdAndCompanyId(Long id, Long companyId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from PlacementDrive d where d.id = :id and d.company.id = :companyId")
    Optional<PlacementDrive> findForUpdate(@Param("id") Long id, @Param("companyId") Long companyId);
}
