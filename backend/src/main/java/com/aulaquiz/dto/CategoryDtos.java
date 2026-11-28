package com.aulaquiz.dto;

import com.aulaquiz.entity.Category;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class CategoryDtos {

    private CategoryDtos() {
    }

    public record CategoryDto(Long id, String name, String description, String color, String icon) {
        public static CategoryDto from(Category c) {
            return c == null ? null : new CategoryDto(c.getId(), c.getName(), c.getDescription(), c.getColor(), c.getIcon());
        }
    }

    public record CategoryRequest(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 60, message = "Máximo 60 caracteres") String name,
            @Size(max = 255, message = "Máximo 255 caracteres") String description,
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "El color debe tener formato #RRGGBB") String color,
            @Pattern(regexp = "^bi-[a-z0-9-]{1,36}$", message = "Icono inválido") String icon
    ) {
    }
}
