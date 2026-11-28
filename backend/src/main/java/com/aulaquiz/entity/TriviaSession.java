package com.aulaquiz.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

@Entity
@Table(name = "trivia_sessions")
public class TriviaSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "trivia_id", nullable = false)
    private Trivia trivia;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "host_id", nullable = false)
    private User host;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SessionMode mode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SessionStatus status;

    @Column(name = "join_code", unique = true, length = 8)
    private String joinCode;

    @Column(name = "current_question_index", nullable = false)
    private int currentQuestionIndex = -1;

    @Column(name = "question_open", nullable = false)
    private boolean questionOpen = false;

    @Column(name = "question_started_at")
    private Instant questionStartedAt;

    @Column(name = "total_questions", nullable = false)
    private int totalQuestions;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "ended_at")
    private Instant endedAt;

    protected TriviaSession() {
    }

    public TriviaSession(Trivia trivia, User host, SessionMode mode, SessionStatus status, int totalQuestions) {
        this.trivia = trivia;
        this.host = host;
        this.mode = mode;
        this.status = status;
        this.totalQuestions = totalQuestions;
    }

    public boolean isHostedBy(Long userId) {
        return host != null && host.getId().equals(userId);
    }

    public Long getId() { return id; }
    public Trivia getTrivia() { return trivia; }
    public User getHost() { return host; }
    public SessionMode getMode() { return mode; }
    public SessionStatus getStatus() { return status; }
    public void setStatus(SessionStatus status) { this.status = status; }
    public String getJoinCode() { return joinCode; }
    public void setJoinCode(String joinCode) { this.joinCode = joinCode; }
    public int getCurrentQuestionIndex() { return currentQuestionIndex; }
    public void setCurrentQuestionIndex(int currentQuestionIndex) { this.currentQuestionIndex = currentQuestionIndex; }
    public boolean isQuestionOpen() { return questionOpen; }
    public void setQuestionOpen(boolean questionOpen) { this.questionOpen = questionOpen; }
    public Instant getQuestionStartedAt() { return questionStartedAt; }
    public void setQuestionStartedAt(Instant questionStartedAt) { this.questionStartedAt = questionStartedAt; }
    public int getTotalQuestions() { return totalQuestions; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getStartedAt() { return startedAt; }
    public void setStartedAt(Instant startedAt) { this.startedAt = startedAt; }
    public Instant getEndedAt() { return endedAt; }
    public void setEndedAt(Instant endedAt) { this.endedAt = endedAt; }
}
