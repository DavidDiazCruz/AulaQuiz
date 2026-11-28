package com.aulaquiz.dto;

import com.aulaquiz.dto.CategoryDtos.CategoryDto;
import com.aulaquiz.entity.Result;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class ResultDtos {

    private ResultDtos() {
    }

    public record ResultSummaryDto(Long id, Long sessionId, Long triviaId, String triviaTitle, CategoryDto category,
                                   String mode, int score, int maxScore, int correctCount, int incorrectCount,
                                   int unansweredCount, int totalQuestions, BigDecimal percentage,
                                   Integer durationSeconds, Integer rankPosition, Instant completedAt) {
        public static ResultSummaryDto from(Result r) {
            return new ResultSummaryDto(r.getId(), r.getSession().getId(), r.getTrivia().getId(),
                    r.getTrivia().getTitle(), CategoryDto.from(r.getTrivia().getCategory()),
                    r.getSession().getMode().name(), r.getScore(), r.getMaxScore(), r.getCorrectCount(),
                    r.getIncorrectCount(), r.getUnansweredCount(), r.getTotalQuestions(), r.getPercentage(),
                    r.getDurationSeconds(), r.getRankPosition(), r.getCompletedAt());
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AnswerReviewDto(Long questionId, int position, String questionText, String selectedOptionText,
                                  String correctOptionText, boolean correct, boolean answered, int pointsAwarded,
                                  Integer responseTimeMs, String explanation) {
    }

    public record ResultDetailDto(ResultSummaryDto summary, String participantName, List<AnswerReviewDto> answers) {
    }

    public record RankingEntryDto(Long resultId, int rank, String participantName, int score, int correctCount,
                                  int totalQuestions, BigDecimal percentage, Integer durationSeconds) {
    }

    public record SessionResultsDto(Long sessionId, Long triviaId, String triviaTitle, String mode, String status,
                                    Instant startedAt, Instant endedAt, List<RankingEntryDto> ranking) {
    }
}
