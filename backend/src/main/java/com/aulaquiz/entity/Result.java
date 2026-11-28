package com.aulaquiz.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "results")
public class Result {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "participant_id", nullable = false, unique = true)
    private SessionParticipant participant;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private TriviaSession session;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "trivia_id", nullable = false)
    private Trivia trivia;

    @Column(nullable = false)
    private int score;

    @Column(name = "max_score", nullable = false)
    private int maxScore;

    @Column(name = "correct_count", nullable = false)
    private int correctCount;

    @Column(name = "incorrect_count", nullable = false)
    private int incorrectCount;

    @Column(name = "unanswered_count", nullable = false)
    private int unansweredCount;

    @Column(name = "total_questions", nullable = false)
    private int totalQuestions;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal percentage;

    @Column(name = "duration_seconds")
    private Integer durationSeconds;

    @Column(name = "rank_position")
    private Integer rankPosition;

    @Column(name = "completed_at", nullable = false)
    private Instant completedAt;

    protected Result() {
    }

    public Result(SessionParticipant participant, int score, int maxScore, int correctCount, int incorrectCount,
                  int unansweredCount, int totalQuestions, BigDecimal percentage, Integer durationSeconds) {
        if (correctCount + incorrectCount + unansweredCount != totalQuestions) {
            throw new IllegalStateException("Conteo de respuestas inconsistente");
        }
        if (score < 0 || score > maxScore) {
            throw new IllegalStateException("Puntaje inconsistente");
        }
        this.participant = participant;
        this.session = participant.getSession();
        this.user = participant.getUser();
        this.trivia = participant.getSession().getTrivia();
        this.score = score;
        this.maxScore = maxScore;
        this.correctCount = correctCount;
        this.incorrectCount = incorrectCount;
        this.unansweredCount = unansweredCount;
        this.totalQuestions = totalQuestions;
        this.percentage = percentage;
        this.durationSeconds = durationSeconds;
        this.completedAt = Instant.now();
    }

    public Long getId() { return id; }
    public SessionParticipant getParticipant() { return participant; }
    public TriviaSession getSession() { return session; }
    public User getUser() { return user; }
    public Trivia getTrivia() { return trivia; }
    public int getScore() { return score; }
    public int getMaxScore() { return maxScore; }
    public int getCorrectCount() { return correctCount; }
    public int getIncorrectCount() { return incorrectCount; }
    public int getUnansweredCount() { return unansweredCount; }
    public int getTotalQuestions() { return totalQuestions; }
    public BigDecimal getPercentage() { return percentage; }
    public Integer getDurationSeconds() { return durationSeconds; }
    public Integer getRankPosition() { return rankPosition; }
    public void setRankPosition(Integer rankPosition) { this.rankPosition = rankPosition; }
    public Instant getCompletedAt() { return completedAt; }
}
