package com.aulaquiz.entity;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "participant_answers",
        uniqueConstraints = @UniqueConstraint(name = "uq_answer_participant_question", columnNames = {"participant_id", "question_id"}))
public class ParticipantAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "participant_id", nullable = false)
    private SessionParticipant participant;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "selected_option_id")
    private AnswerOption selectedOption;

    @Column(nullable = false)
    private boolean correct;

    @Column(name = "points_awarded", nullable = false)
    private int pointsAwarded;

    @Column(name = "response_time_ms")
    private Integer responseTimeMs;

    @Column(name = "answered_at", nullable = false)
    private Instant answeredAt;

    protected ParticipantAnswer() {
    }

    public ParticipantAnswer(SessionParticipant participant, Question question, AnswerOption selectedOption,
                             boolean correct, int pointsAwarded, Integer responseTimeMs) {
        if (!correct && pointsAwarded != 0) {
            throw new IllegalArgumentException("Una respuesta incorrecta no puede otorgar puntos");
        }
        this.participant = participant;
        this.question = question;
        this.selectedOption = selectedOption;
        this.correct = correct;
        this.pointsAwarded = pointsAwarded;
        this.responseTimeMs = responseTimeMs;
        this.answeredAt = Instant.now();
    }

    public Long getId() { return id; }
    public SessionParticipant getParticipant() { return participant; }
    public Question getQuestion() { return question; }
    public AnswerOption getSelectedOption() { return selectedOption; }
    public boolean isCorrect() { return correct; }
    public int getPointsAwarded() { return pointsAwarded; }
    public Integer getResponseTimeMs() { return responseTimeMs; }
    public Instant getAnsweredAt() { return answeredAt; }
}
