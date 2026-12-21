package com.comcon.repo;

import com.comcon.entity.Role;
import com.comcon.entity.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    long countByRole(Role role);

    List<User> findAllByOrderByCreatedAtDesc();
}
