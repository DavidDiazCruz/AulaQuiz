package com.aulaquiz.dto;

import com.aulaquiz.entity.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class AuthDtos {

    private AuthDtos() {
    }

    /** Perfiles que se pueden elegir en el registro público (nunca administrador). */
    public enum PublicRole { TEACHER, STUDENT }

    public static final String PASSWORD_REGEX = "^(?=.*[A-Za-z])(?=.*\\d).{8,72}$";
    public static final String PASSWORD_MESSAGE = "La contraseña debe tener entre 8 y 72 caracteres e incluir letras y números";

    public record RegisterRequest(
            @NotBlank(message = "El nombre es obligatorio")
            @Size(min = 3, max = 120, message = "El nombre debe tener entre 3 y 120 caracteres")
            String fullName,
            @NotBlank(message = "El correo es obligatorio")
            @Email(message = "El correo no es válido")
            @Size(max = 160, message = "El correo es demasiado largo")
            String email,
            @NotBlank(message = "La contraseña es obligatoria")
            @Pattern(regexp = PASSWORD_REGEX, message = PASSWORD_MESSAGE)
            String password,
            @NotNull(message = "Selecciona un perfil")
            PublicRole role
    ) {
    }

    public record LoginRequest(
            @NotBlank(message = "El correo es obligatorio") @Email(message = "El correo no es válido") String email,
            @NotBlank(message = "La contraseña es obligatoria") String password
    ) {
    }

    public record UserDto(Long id, String fullName, String email, String role, boolean active, boolean demo,
                          Instant createdAt) {
        public static UserDto from(User user) {
            return new UserDto(user.getId(), user.getFullName(), user.getEmail(),
                    user.getRole().getName().name().replace("ROLE_", ""), user.isActive(), user.isDemo(),
                    user.getCreatedAt());
        }
    }

    public record AuthResponse(String token, long expiresInMinutes, UserDto user) {
    }

    public record UpdateProfileRequest(
            @NotBlank(message = "El nombre es obligatorio")
            @Size(min = 3, max = 120, message = "El nombre debe tener entre 3 y 120 caracteres")
            String fullName
    ) {
    }

    public record ChangePasswordRequest(
            @NotBlank(message = "Ingresa tu contraseña actual") String currentPassword,
            @NotBlank(message = "La nueva contraseña es obligatoria")
            @Pattern(regexp = PASSWORD_REGEX, message = PASSWORD_MESSAGE)
            String newPassword
    ) {
    }
}
