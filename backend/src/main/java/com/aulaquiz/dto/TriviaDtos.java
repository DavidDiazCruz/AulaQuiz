package com.aulaquiz.dto;

import com.aulaquiz.dto.CategoryDtos.CategoryDto;
import com.aulaquiz.entity.AnswerOption;
import com.aulaquiz.entity.Question;
import com.aulaquiz.entity.QuestionType;
import com.aulaquiz.entity.Trivia;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class TriviaDtos {

    private TriviaDtos() {
    }

    public record TriviaRequest(
            @NotBlank(message = "El título es obligatorio")
            @Size(min = 3, max = 150, message = "El título debe tener entre 3 y 150 caracteres")
            String title,
            @Size(max = 2000, message = "La descripción admite máximo 2000 caracteres")
            String description,
            Long categoryId,
            Boolean allowRetries
    ) {
    }

    public record OptionRequest(
            Long id,
            @NotBlank(message = "El texto de la opción es obligatorio")
            @Size(max = 200, message = "Cada opción admite máximo 200 caracteres")
            String text,
            boolean correct
    ) {
    }

    public record QuestionRequest(
            @NotNull(message = "Selecciona el tipo de pregunta") QuestionType type,
            @NotBlank(message = "El enunciado es obligatorio")
            @Size(max = 500, message = "El enunciado admite máximo 500 caracteres")
            String text,
            @NotNull(message = "Define el tiempo para responder")
            @Min(value = 5, message = "El tiempo mínimo es de 5 segundos")
            @Max(value = 300, message = "El tiempo máximo es de 300 segundos")
            Integer timeLimitSeconds,
            @Min(value = 0, message = "Los puntos no pueden ser negativos")
            @Max(value = 10000, message = "Máximo 10000 puntos por pregunta")
            Integer points,
            @Size(max = 500) String imageUrl,
            @Size(max = 500) String videoUrl,
            @Size(max = 500) String resourceUrl,
            @Size(max = 500, message = "La explicación admite máximo 500 caracteres") String explanation,
            @NotEmpty(message = "Agrega las opciones de respuesta")
            @Size(max = 6, message = "Máximo 6 opciones")
            List<@Valid OptionRequest> options
    ) {
    }

    public record ReorderRequest(@NotEmpty List<Long> questionIds) {
    }

    /** Opción con indicador de respuesta correcta: solo para el docente dueño. */
    public record OptionDto(Long id, String text, boolean correct, int position) {
        public static OptionDto from(AnswerOption o) {
            return new OptionDto(o.getId(), o.getText(), o.isCorrect(), o.getPosition());
        }
    }

    public record QuestionDto(Long id, QuestionType type, String text, int timeLimitSeconds, int points,
                              int position, String imageUrl, String videoUrl, String resourceUrl,
                              String explanation, List<OptionDto> options) {
        public static QuestionDto from(Question q) {
            return new QuestionDto(q.getId(), q.getType(), q.getText(), q.getTimeLimitSeconds(), q.getPoints(),
                    q.getPosition(), q.getImageUrl(), q.getVideoUrl(), q.getResourceUrl(), q.getExplanation(),
                    q.getOptions().stream().map(OptionDto::from).toList());
        }
    }

    public record TriviaSummaryDto(Long id, String title, String description, CategoryDto category,
                                   String status, String accessCode, boolean allowRetries, boolean demo,
                                   long questionCount, String ownerName, Instant publishedAt, Instant updatedAt) {
        public static TriviaSummaryDto from(Trivia t, long questionCount) {
            return new TriviaSummaryDto(t.getId(), t.getTitle(), t.getDescription(), CategoryDto.from(t.getCategory()),
                    t.getStatus().name(), t.getAccessCode(), t.isAllowRetries(), t.isDemo(), questionCount,
                    t.getOwner().getFullName(), t.getPublishedAt(), t.getUpdatedAt());
        }
    }

    public record TriviaDetailDto(Long id, String title, String description, CategoryDto category, String status,
                                  String accessCode, boolean allowRetries, boolean demo, boolean hasActivity,
                                  Instant publishedAt, Instant createdAt, Instant updatedAt,
                                  List<QuestionDto> questions) {
    }

    /** Tarjeta de actividad visible para estudiantes (sin respuestas). */
    public record AvailableTriviaDto(Long id, String title, String description, CategoryDto category,
                                     long questionCount, String teacherName, boolean demo, boolean allowRetries,
                                     boolean completed, Instant publishedAt) {
    }
}
