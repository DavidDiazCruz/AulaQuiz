package com.aulaquiz.dto;

import com.aulaquiz.dto.PlayDtos.PublicQuestionDto;
import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class SessionDtos {

    private SessionDtos() {
    }

    public record CreateSessionRequest(@NotNull(message = "Selecciona una trivia") Long triviaId) {
    }

    public record ParticipantDto(Long participantId, Long userId, String nickname, int score, int rank,
                                 boolean answeredCurrent) {
    }

    /** Se revela solo cuando la pregunta se cierra. */
    public record RevealDto(Long questionId, Long correctOptionId, String explanation, Map<Long, Long> distribution) {
    }

    /** Información privada del participante que consulta (nunca se difunde por WebSocket). */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record MyStatusDto(Long participantId, int score, Long selectedOptionId, Boolean lastCorrect,
                              Integer lastPoints, Long resultId) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record SessionStateDto(String event, Long sessionId, Long triviaId, String triviaTitle, String joinCode,
                                  String status, String hostName, int totalQuestions, int currentQuestionIndex,
                                  boolean questionOpen, PublicQuestionDto currentQuestion,
                                  Instant questionStartedAt, Instant questionEndsAt, Instant serverTime,
                                  int answeredCount, RevealDto reveal, List<ParticipantDto> participants,
                                  MyStatusDto me) {
        public SessionStateDto withEvent(String newEvent) {
            return new SessionStateDto(newEvent, sessionId, triviaId, triviaTitle, joinCode, status, hostName,
                    totalQuestions, currentQuestionIndex, questionOpen, currentQuestion, questionStartedAt,
                    questionEndsAt, serverTime, answeredCount, reveal, participants, null);
        }

        public SessionStateDto withMe(MyStatusDto myStatus) {
            return new SessionStateDto(event, sessionId, triviaId, triviaTitle, joinCode, status, hostName,
                    totalQuestions, currentQuestionIndex, questionOpen, currentQuestion, questionStartedAt,
                    questionEndsAt, serverTime, answeredCount, reveal, participants, myStatus);
        }
    }

    public record SessionSummaryDto(Long sessionId, Long triviaId, String triviaTitle, String mode, String status,
                                    String joinCode, String hostName, long participantCount,
                                    Double averagePercentage, Instant createdAt, Instant endedAt) {
    }
}
