package com.aulaquiz.controller;

import com.aulaquiz.dto.AuthDtos.AuthResponse;
import com.aulaquiz.dto.AuthDtos.ChangePasswordRequest;
import com.aulaquiz.dto.AuthDtos.LoginRequest;
import com.aulaquiz.dto.AuthDtos.RegisterRequest;
import com.aulaquiz.dto.AuthDtos.UpdateProfileRequest;
import com.aulaquiz.dto.AuthDtos.UserDto;
import com.aulaquiz.security.AuthUser;
import com.aulaquiz.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }
/*Esta petición utiliza el endpoint `/api/auth/register`, que es el encargado de recibir las solicitudes de registro.*/
    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/auth/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    /**
     * La sesión es stateless (JWT): el cliente elimina el token. El endpoint existe para
     * dejar constancia explícita del cierre de sesión y permitir ampliarlo (lista de revocación).
     */
    @PostMapping("/auth/logout")
    public ResponseEntity<Void> logout() {
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/auth/me")
    public UserDto me(@AuthenticationPrincipal AuthUser user) {
        return authService.me(user);
    }

    @PutMapping("/users/me")
    public UserDto updateProfile(@AuthenticationPrincipal AuthUser user,
                                 @Valid @RequestBody UpdateProfileRequest request) {
        return authService.updateProfile(user, request);
    }

    @PutMapping("/users/me/password")
    public ResponseEntity<Void> changePassword(@AuthenticationPrincipal AuthUser user,
                                               @Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(user, request);
        return ResponseEntity.noContent().build();
    }
}
