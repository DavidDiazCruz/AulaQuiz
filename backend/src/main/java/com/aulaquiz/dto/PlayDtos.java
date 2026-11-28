package com.aulaquiz.dto;

import com.aulaquiz.entity.AnswerOption;
import com.aulaquiz.entity.Question;
import com.aulaquiz.entity.QuestionType;
import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;

public final class PlayDtos {

    private PlayDtos() {
    }

    /** Opción visible para quien responde: nunca incluye si es correcta. */
    public record PublicOptionDto(Long id, String text) {
        public static PublicOptionDto from(AnswerOption o) {
            return new PublicOptionDto(o.getId(), o.getText());
        }
    }

    /** Pregunta visible para quien responde. */
    public record PublicQuestionDto(Long id, QuestionType type, String text, int timeLimitSeconds, int points,
                                    String imageUrl, String videoUrl, String resourceUrl,
                                    List<PublicOptionDto> options) {
        public static PublicQuestionDto from(Question q) {
            return new PublicQuestionDto(q.getId(), q.getType(), q.getText(), q.getTimeLimitSeconds(), q.getPoints(),
                    q.getImageUrl(), q.getVideoUrl(), q.getResourceUrl(),
                    q.getOptions().stream().map(PublicOptionDto::from).toList());
        }
    }

    public record AnswerRequest(@NotNull(message = "La pregunta es obligatoria") Long questionId, Long optionId) {
    }

    public record JoinRequest(@NotNull(message = "Ingresa un código") String code) {
    }

    /** Resultado de buscar un código: puede ser una partida grupal o una trivia individual. */
    public record JoinTargetDto(String type, Long triviaId, Long sessionId, String title) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AttemptStateDto(Long attemptId, Long triviaId, String triviaTitle, int totalQuestions,
                                  int currentIndex, int score, boolean finished, PublicQuestionDto question,
                                  Instant questionServedAt, Instant questionDeadline, Instant serverTime,
                                  Long resultId) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AnswerFeedbackDto(boolean correct, boolean timedOut, Long selectedOptionId, Long correctOptionId,
                                    int pointsAwarded, int totalScore, String explanation, boolean finished,
                                    Long resultId) {
    }
}
