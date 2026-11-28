package com.aulaquiz.repository;

import com.aulaquiz.entity.Role;
import com.aulaquiz.entity.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RoleRepository extends JpaRepository<Role, Long> {

    Optional<Role> findByName(RoleName name);
}
