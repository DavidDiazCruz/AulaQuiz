package com.aulaquiz.service;

import com.aulaquiz.dto.AuthDtos.AuthResponse;
import com.aulaquiz.dto.AuthDtos.ChangePasswordRequest;
import com.aulaquiz.dto.AuthDtos.LoginRequest;
import com.aulaquiz.dto.AuthDtos.RegisterRequest;
import com.aulaquiz.dto.AuthDtos.UpdateProfileRequest;
import com.aulaquiz.dto.AuthDtos.UserDto;
import com.aulaquiz.entity.Role;
import com.aulaquiz.entity.RoleName;
import com.aulaquiz.entity.User;
import com.aulaquiz.exception.ApiException;
import com.aulaquiz.repository.RoleRepository;
import com.aulaquiz.repository.UserRepository;
import com.aulaquiz.security.AuthUser;
import com.aulaquiz.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, RoleRepository roleRepository, PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager, JwtService jwtService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw ApiException.conflict("Ya existe una cuenta registrada con ese correo");
        }
        // El registro público solo permite docente o estudiante; el administrador nunca se asigna aquí.
        RoleName roleName = request.role() == com.aulaquiz.dto.AuthDtos.PublicRole.TEACHER
                ? RoleName.ROLE_TEACHER : RoleName.ROLE_STUDENT;
        User user = new User(request.fullName().trim(), email, passwordEncoder.encode(request.password()),
                findRole(roleName));
        userRepository.save(user);
        AuthUser authUser = AuthUser.from(user);
        return new AuthResponse(jwtService.generateToken(authUser), jwtService.getExpirationMinutes(), UserDto.from(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizeEmail(request.email()), request.password()));
        AuthUser authUser = (AuthUser) auth.getPrincipal();
        User user = userRepository.findById(authUser.getId())
                .orElseThrow(() -> ApiException.unauthorized("Usuario no encontrado"));
        return new AuthResponse(jwtService.generateToken(authUser), jwtService.getExpirationMinutes(), UserDto.from(user));
    }

    @Transactional(readOnly = true)
    public UserDto me(AuthUser current) {
        return UserDto.from(getUser(current.getId()));
    }

    @Transactional
    public UserDto updateProfile(AuthUser current, UpdateProfileRequest request) {
        User user = getUser(current.getId());
        user.setFullName(request.fullName().trim());
        return UserDto.from(user);
    }

    @Transactional
    public void changePassword(AuthUser current, ChangePasswordRequest request) {
        User user = getUser(current.getId());
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("La contraseña actual no es correcta");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("La nueva contraseña debe ser diferente a la actual");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
    }

    public User getUser(Long id) {
        return userRepository.findById(id).orElseThrow(() -> ApiException.notFound("Usuario no encontrado"));
    }

    public Role findRole(RoleName name) {
        return roleRepository.findByName(name)
                .orElseThrow(() -> new IllegalStateException("Rol no configurado: " + name));
    }

    public static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
