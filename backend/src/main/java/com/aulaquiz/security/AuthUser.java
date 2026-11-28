package com.aulaquiz.security;

import com.aulaquiz.entity.RoleName;
import com.aulaquiz.entity.User;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

/**
 * Usuario autenticado disponible en el contexto de seguridad. No expone la entidad JPA.
 */
public class AuthUser implements UserDetails {

    private final Long id;
    private final String email;
    private final String fullName;
    private final String passwordHash;
    private final RoleName role;
    private final boolean active;

    public AuthUser(Long id, String email, String fullName, String passwordHash, RoleName role, boolean active) {
        this.id = id;
        this.email = email;
        this.fullName = fullName;
        this.passwordHash = passwordHash;
        this.role = role;
        this.active = active;
    }

    public static AuthUser from(User user) {
        return new AuthUser(user.getId(), user.getEmail(), user.getFullName(), user.getPasswordHash(),
                user.getRole().getName(), user.isActive());
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public String getFullName() { return fullName; }
    public RoleName getRole() { return role; }

    public boolean isAdmin() { return role == RoleName.ROLE_ADMIN; }
    public boolean isTeacher() { return role == RoleName.ROLE_TEACHER; }
    public boolean isStudent() { return role == RoleName.ROLE_STUDENT; }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority(role.name()));
    }

    @Override
    public String getPassword() { return passwordHash; }

    @Override
    public String getUsername() { return email; }

    @Override
    public boolean isEnabled() { return active; }
}
