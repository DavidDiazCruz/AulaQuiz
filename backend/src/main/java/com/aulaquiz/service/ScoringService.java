package com.aulaquiz.service;

import com.aulaquiz.entity.ParticipantAnswer;
import com.aulaquiz.entity.Question;
import com.aulaquiz.entity.Result;
import com.aulaquiz.entity.SessionParticipant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

/**
 * Reglas de puntuación de AulaQuiz. Todo el cálculo ocurre en el servidor.
 * <p>
 * Una respuesta correcta otorga entre el 50% y el 100% de los puntos de la pregunta según la rapidez:
 * responder al instante da el 100%, responder justo al límite da el 50%. Incorrecta o sin responder = 0.
 */
@Service
public class ScoringService {

    private static final Logger log = LoggerFactory.getLogger(ScoringService.class);

    /** Margen de tolerancia por latencia de red al validar el tiempo de respuesta. */
    public static final long GRACE_MILLIS = 1500;

    public int pointsFor(Question question, boolean correct, long elapsedMillis) {
        if (!correct || question.getPoints() <= 0) {
            return 0;
        }
        long limit = question.getTimeLimitSeconds() * 1000L;
        long clamped = Math.max(0, Math.min(elapsedMillis, limit));
        double speedFactor = 1.0 - (double) clamped / limit;
        int points = (int) Math.round(question.getPoints() * (0.5 + 0.5 * speedFactor));
        return Math.max(0, Math.min(points, question.getPoints()));
    }

    public boolean isWithinTime(Question question, long elapsedMillis) {
        return elapsedMillis <= question.getTimeLimitSeconds() * 1000L + GRACE_MILLIS;
    }

    public BigDecimal percentage(int correct, int total) {
        if (total <= 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return BigDecimal.valueOf(correct * 100L)
                .divide(BigDecimal.valueOf(total), 2, RoundingMode.HALF_UP);
    }

    /**
     * Construye el resultado final validando la consistencia entre las respuestas registradas
     * y el puntaje acumulado del participante.
     */
    public Result buildResult(SessionParticipant participant, List<Question> questions,
                              List<ParticipantAnswer> answers, Instant start, Instant end) {
        int correct = (int) answers.stream().filter(ParticipantAnswer::isCorrect).count();
        int incorrect = (int) answers.stream()
                .filter(a -> !a.isCorrect() && a.getSelectedOption() != null).count();
        int total = Math.max(questions.size(), correct + incorrect);
        int unanswered = total - correct - incorrect;
        int maxScore = questions.stream().mapToInt(Question::getPoints).sum();
        int scoreFromAnswers = answers.stream().mapToInt(ParticipantAnswer::getPointsAwarded).sum();
        if (scoreFromAnswers != participant.getScore()) {
            log.warn("Puntaje acumulado ({}) distinto al de las respuestas ({}) para el participante {}. Se usa el de las respuestas.",
                    participant.getScore(), scoreFromAnswers, participant.getId());
        }
        int score = Math.min(scoreFromAnswers, Math.max(maxScore, 0));
        Integer duration = (start != null && end != null)
                ? (int) Math.max(0, Duration.between(start, end).toSeconds()) : null;
        return new Result(participant, score, maxScore, correct, incorrect, unanswered, total,
                percentage(correct, total), duration);
    }
}
