package com.aulaquiz.repository;

import com.aulaquiz.entity.RoleName;
import com.aulaquiz.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    long countByRole_Name(RoleName roleName);

    @Query("""
            select u from User u
            where (:search = '' or lower(u.fullName) like concat('%', :search, '%')
                   or u.email like concat('%', :search, '%'))
              and (:role is null or u.role.name = :role)
            """)
    Page<User> search(@Param("search") String search, @Param("role") RoleName role, Pageable pageable);
}
