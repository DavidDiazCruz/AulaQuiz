package com.aulaquiz.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

@Entity
@Table(name = "session_participants",
        uniqueConstraints = @UniqueConstraint(name = "uq_participant_session_user", columnNames = {"session_id", "user_id"}))
public class SessionParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private TriviaSession session;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 60)
    private String nickname;

    @Column(nullable = false)
    private int score = 0;

    @Column(name = "current_question_index", nullable = false)
    private int currentQuestionIndex = 0;

    @Column(name = "current_question_served_at")
    private Instant currentQuestionServedAt;

    @CreationTimestamp
    @Column(name = "joined_at", nullable = false, updatable = false)
    private Instant joinedAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

    protected SessionParticipant() {
    }

    public SessionParticipant(TriviaSession session, User user, String nickname) {
        this.session = session;
        this.user = user;
        this.nickname = nickname;
    }

    public void addScore(int points) {
        if (points < 0) {
            throw new IllegalArgumentException("Los puntos no pueden ser negativos");
        }
        this.score += points;
    }

    public Long getId() { return id; }
    public TriviaSession getSession() { return session; }
    public User getUser() { return user; }
    public String getNickname() { return nickname; }
    public int getScore() { return score; }
    public int getCurrentQuestionIndex() { return currentQuestionIndex; }
    public void setCurrentQuestionIndex(int currentQuestionIndex) { this.currentQuestionIndex = currentQuestionIndex; }
    public Instant getCurrentQuestionServedAt() { return currentQuestionServedAt; }
    public void setCurrentQuestionServedAt(Instant currentQuestionServedAt) { this.currentQuestionServedAt = currentQuestionServedAt; }
    public Instant getJoinedAt() { return joinedAt; }
    public Instant getFinishedAt() { return finishedAt; }
    public void setFinishedAt(Instant finishedAt) { this.finishedAt = finishedAt; }
}
