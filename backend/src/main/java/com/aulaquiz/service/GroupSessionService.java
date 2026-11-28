package com.aulaquiz.service;

import com.aulaquiz.dto.PlayDtos.AnswerRequest;
import com.aulaquiz.dto.SessionDtos.MyStatusDto;
import com.aulaquiz.dto.SessionDtos.SessionStateDto;
import com.aulaquiz.entity.AnswerOption;
import com.aulaquiz.entity.ParticipantAnswer;
import com.aulaquiz.entity.Question;
import com.aulaquiz.entity.Result;
import com.aulaquiz.entity.SessionMode;
import com.aulaquiz.entity.SessionParticipant;
import com.aulaquiz.entity.SessionStatus;
import com.aulaquiz.entity.Trivia;
import com.aulaquiz.entity.TriviaSession;
import com.aulaquiz.entity.TriviaStatus;
import com.aulaquiz.entity.User;
import com.aulaquiz.exception.ApiException;
import com.aulaquiz.repository.ParticipantAnswerRepository;
import com.aulaquiz.repository.QuestionRepository;
import com.aulaquiz.repository.ResultRepository;
import com.aulaquiz.repository.SessionParticipantRepository;
import com.aulaquiz.repository.TriviaRepository;
import com.aulaquiz.repository.TriviaSessionRepository;
import com.aulaquiz.repository.UserRepository;
import com.aulaquiz.security.AuthUser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

/**
 * Partidas grupales en tiempo real. El estado vive en PostgreSQL; los cambios se serializan por sesión
 * y, tras confirmar cada transacción, se difunden por WebSocket (STOMP) a docente y estudiantes.
 */
@Service
public class GroupSessionService {

    private static final Logger log = LoggerFactory.getLogger(GroupSessionService.class);
    private static final List<SessionStatus> JOINABLE = List.of(SessionStatus.WAITING, SessionStatus.IN_PROGRESS);

    private final TriviaRepository triviaRepository;
    private final QuestionRepository questionRepository;
    private final TriviaSessionRepository sessionRepository;
    private final SessionParticipantRepository participantRepository;
    private final ParticipantAnswerRepository answerRepository;
    private final ResultRepository resultRepository;
    private final UserRepository userRepository;
    private final AccessCodeGenerator codeGenerator;
    private final ScoringService scoringService;
    private final SessionStateAssembler assembler;
    private final SessionEventPublisher publisher;
    private final TransactionTemplate tx;
    private final TaskScheduler scheduler;
    private final Map<Long, Object> locks = new ConcurrentHashMap<>();

    public GroupSessionService(TriviaRepository triviaRepository, QuestionRepository questionRepository,
                               TriviaSessionRepository sessionRepository,
                               SessionParticipantRepository participantRepository,
                               ParticipantAnswerRepository answerRepository, ResultRepository resultRepository,
                               UserRepository userRepository, AccessCodeGenerator codeGenerator,
                               ScoringService scoringService, SessionStateAssembler assembler,
                               SessionEventPublisher publisher, PlatformTransactionManager transactionManager,
                               @Qualifier("sessionTimerScheduler") TaskScheduler scheduler) {
        this.triviaRepository = triviaRepository;
        this.questionRepository = questionRepository;
        this.sessionRepository = sessionRepository;
        this.participantRepository = participantRepository;
        this.answerRepository = answerRepository;
        this.resultRepository = resultRepository;
        this.userRepository = userRepository;
        this.codeGenerator = codeGenerator;
        this.scoringService = scoringService;
        this.assembler = assembler;
        this.publisher = publisher;
        this.tx = new TransactionTemplate(transactionManager);
        this.scheduler = scheduler;
    }

    // ------------------------------------------------------------------ docente

    public SessionStateDto create(Long triviaId, AuthUser current) {
        return tx.execute(status -> {
            Trivia trivia = triviaRepository.findById(triviaId)
                    .orElseThrow(() -> ApiException.notFound("Trivia no encontrada"));
            if (!current.isAdmin() && !trivia.isOwnedBy(current.getId())) {
                throw ApiException.forbidden("Solo puedes iniciar partidas con tus propias trivias");
            }
            if (trivia.getStatus() != TriviaStatus.PUBLISHED) {
                throw ApiException.conflict("Publica la trivia antes de iniciar una partida grupal");
            }
            int total = (int) questionRepository.countByTrivia_Id(triviaId);
            if (total == 0) {
                throw ApiException.conflict("La trivia no tiene preguntas");
            }
            User host = userRepository.getReferenceById(current.getId());
            TriviaSession session = new TriviaSession(trivia, host, SessionMode.GROUP, SessionStatus.WAITING, total);
            session.setJoinCode(codeGenerator.generateUniqueCode());
            sessionRepository.save(session);
            return assembler.build(session, "CREATED");
        });
    }

    public SessionStateDto start(Long sessionId, AuthUser current) {
        return mutate(sessionId, () -> {
            TriviaSession session = getHosted(sessionId, current);
            if (session.getStatus() != SessionStatus.WAITING) {
                throw ApiException.conflict("La partida ya fue iniciada");
            }
            if (participantRepository.countBySession_Id(sessionId) == 0) {
                throw ApiException.conflict("Espera a que al menos un estudiante se una a la sala");
            }
            session.setStatus(SessionStatus.IN_PROGRESS);
            session.setStartedAt(Instant.now());
            Question question = openQuestion(session, 0);
            return new Mutation(assembler.build(session, "QUESTION_STARTED"), question, 0);
        });
    }

    public SessionStateDto closeQuestion(Long sessionId, AuthUser current) {
        return mutate(sessionId, () -> {
            TriviaSession session = getHosted(sessionId, current);
            requireInProgress(session);
            if (!session.isQuestionOpen()) {
                return new Mutation(assembler.build(session, "QUESTION_CLOSED"), null, -1);
            }
            session.setQuestionOpen(false);
            return new Mutation(assembler.build(session, "QUESTION_CLOSED"), null, -1);
        });
    }

    public SessionStateDto next(Long sessionId, AuthUser current) {
        return mutate(sessionId, () -> {
            TriviaSession session = getHosted(sessionId, current);
            requireInProgress(session);
            session.setQuestionOpen(false);
            int nextIndex = session.getCurrentQuestionIndex() + 1;
            if (nextIndex >= session.getTotalQuestions()) {
                finishInternal(session);
                return new Mutation(assembler.build(session, "SESSION_FINISHED"), null, -1);
            }
            Question question = openQuestion(session, nextIndex);
            return new Mutation(assembler.build(session, "QUESTION_STARTED"), question, nextIndex);
        });
    }

    public SessionStateDto finish(Long sessionId, AuthUser current) {
        return mutate(sessionId, () -> {
            TriviaSession session = getHosted(sessionId, current);
            if (session.getStatus() == SessionStatus.WAITING) {
                session.setStatus(SessionStatus.CANCELLED);
                session.setEndedAt(Instant.now());
                return new Mutation(assembler.build(session, "SESSION_CANCELLED"), null, -1);
            }
            requireInProgress(session);
            session.setQuestionOpen(false);
            finishInternal(session);
            return new Mutation(assembler.build(session, "SESSION_FINISHED"), null, -1);
        });
    }

    // ------------------------------------------------------------------ estudiantes

    public SessionStateDto join(String rawCode, AuthUser current) {
        String code = AccessCodeGenerator.normalize(rawCode);
        TriviaSession found = tx.execute(status -> sessionRepository
                .findByJoinCodeAndModeAndStatusIn(code, SessionMode.GROUP, JOINABLE)
                .orElseThrow(() -> ApiException.notFound("El código no corresponde a una partida activa")));
        Long sessionId = found.getId();
        SessionStateDto[] personal = new SessionStateDto[1];
        mutate(sessionId, () -> {
            TriviaSession session = sessionRepository.findById(sessionId).orElseThrow();
            if (!JOINABLE.contains(session.getStatus())) {
                throw ApiException.conflict("La partida ya terminó");
            }
            boolean alreadyIn = participantRepository.existsBySession_IdAndUser_Id(sessionId, current.getId());
            if (!alreadyIn) {
                User user = userRepository.getReferenceById(current.getId());
                participantRepository.saveAndFlush(new SessionParticipant(session, user, current.getFullName()));
            }
            personal[0] = assembler.build(session, "JOINED", current.getId());
            return new Mutation(alreadyIn ? null : assembler.build(session, "PARTICIPANT_JOINED"), null, -1);
        });
        return personal[0];
    }

    public MyStatusDto answer(Long sessionId, AuthUser current, AnswerRequest request) {
        MyStatusDto[] mine = new MyStatusDto[1];
        boolean[] allAnswered = new boolean[1];
        mutate(sessionId, () -> {
            TriviaSession session = sessionRepository.findById(sessionId)
                    .orElseThrow(() -> ApiException.notFound("Partida no encontrada"));
            SessionParticipant participant = participantRepository.findBySession_IdAndUser_Id(sessionId, current.getId())
                    .orElseThrow(() -> ApiException.forbidden("No participas en esta partida"));
            if (session.getStatus() != SessionStatus.IN_PROGRESS || !session.isQuestionOpen()) {
                throw ApiException.conflict("La pregunta ya está cerrada");
            }
            Question question = currentQuestion(session);
            if (!question.getId().equals(request.questionId())) {
                throw ApiException.conflict("Esta pregunta ya no está activa");
            }
            if (answerRepository.existsByParticipant_IdAndQuestion_Id(participant.getId(), question.getId())) {
                throw ApiException.conflict("Ya respondiste esta pregunta");
            }
            long elapsed = Duration.between(session.getQuestionStartedAt(), Instant.now()).toMillis();
            if (!scoringService.isWithinTime(question, elapsed)) {
                throw ApiException.conflict("Se agotó el tiempo para responder");
            }
            AnswerOption selected = null;
            if (request.optionId() != null) {
                selected = question.getOptions().stream().filter(o -> o.getId().equals(request.optionId()))
                        .findFirst()
                        .orElseThrow(() -> ApiException.badRequest("La opción seleccionada no pertenece a esta pregunta"));
            }
            boolean correct = selected != null && selected.isCorrect();
            int points = scoringService.pointsFor(question, correct, elapsed);
            answerRepository.saveAndFlush(new ParticipantAnswer(participant, question, selected, correct, points,
                    (int) Math.max(0, elapsed)));
            participant.addScore(points);
            participantRepository.flush();

            long answered = answerRepository.findBySessionAndQuestion(sessionId, question.getId()).size();
            long totalParticipants = participantRepository.countBySession_Id(sessionId);
            allAnswered[0] = answered >= totalParticipants;
            if (allAnswered[0]) {
                session.setQuestionOpen(false);
            }
            mine[0] = new MyStatusDto(participant.getId(), participant.getScore(),
                    selected != null ? selected.getId() : null, null, null, null);
            String event = allAnswered[0] ? "QUESTION_CLOSED" : "ANSWER_RECEIVED";
            return new Mutation(assembler.build(session, event), null, -1);
        });
        return mine[0];
    }

    // ------------------------------------------------------------------ consulta

    public SessionStateDto state(Long sessionId, AuthUser current) {
        return tx.execute(status -> {
            TriviaSession session = sessionRepository.findById(sessionId)
                    .filter(s -> s.getMode() == SessionMode.GROUP)
                    .orElseThrow(() -> ApiException.notFound("Partida no encontrada"));
            if (!canView(session, current)) {
                throw ApiException.forbidden("No tienes acceso a esta partida");
            }
            return assembler.build(session, "STATE", current.getId());
        });
    }

    /** Usado por el interceptor WebSocket para autorizar suscripciones. */
    public boolean canSubscribe(Long sessionId, AuthUser user) {
        Boolean allowed = tx.execute(status -> sessionRepository.findById(sessionId)
                .map(s -> canView(s, user)).orElse(false));
        return Boolean.TRUE.equals(allowed);
    }

    private boolean canView(TriviaSession session, AuthUser user) {
        return user.isAdmin() || session.isHostedBy(user.getId())
                || participantRepository.existsBySession_IdAndUser_Id(session.getId(), user.getId());
    }

    // ------------------------------------------------------------------ internos

    private record Mutation(SessionStateDto broadcast, Question openedQuestion, int openedIndex) {
    }

    /**
     * Ejecuta un cambio con exclusión mutua por sesión, confirma la transacción, difunde el nuevo estado
     * y programa el cierre automático de la pregunta cuando corresponde.
     */
    private SessionStateDto mutate(Long sessionId, Supplier<Mutation> action) {
        Mutation mutation;
        synchronized (locks.computeIfAbsent(sessionId, id -> new Object())) {
            mutation = tx.execute(status -> action.get());
        }
        if (mutation == null) {
            return null;
        }
        if (mutation.broadcast() != null) {
            publisher.publish(mutation.broadcast());
            String status = mutation.broadcast().status();
            if ("FINISHED".equals(status) || "CANCELLED".equals(status)) {
                locks.remove(sessionId);
            }
        }
        if (mutation.openedQuestion() != null) {
            scheduleAutoClose(sessionId, mutation.openedIndex(), mutation.openedQuestion().getTimeLimitSeconds());
        }
        return mutation.broadcast();
    }

    private void scheduleAutoClose(Long sessionId, int index, int seconds) {
        Instant when = Instant.now().plusSeconds(seconds).plusMillis(ScoringService.GRACE_MILLIS);
        scheduler.schedule(() -> {
            try {
                mutate(sessionId, () -> {
                    TriviaSession session = sessionRepository.findById(sessionId).orElse(null);
                    if (session == null || session.getStatus() != SessionStatus.IN_PROGRESS
                            || !session.isQuestionOpen() || session.getCurrentQuestionIndex() != index) {
                        return new Mutation(null, null, -1);
                    }
                    session.setQuestionOpen(false);
                    return new Mutation(assembler.build(session, "QUESTION_CLOSED"), null, -1);
                });
            } catch (Exception e) {
                log.warn("No se pudo cerrar automáticamente la pregunta {} de la sesión {}: {}", index, sessionId, e.getMessage());
            }
        }, when);
    }

    private Question openQuestion(TriviaSession session, int index) {
        session.setCurrentQuestionIndex(index);
        session.setQuestionOpen(true);
        session.setQuestionStartedAt(Instant.now());
        return currentQuestion(session);
    }

    private Question currentQuestion(TriviaSession session) {
        List<Question> questions = questionRepository.findByTrivia_IdOrderByPositionAsc(session.getTrivia().getId());
        int index = session.getCurrentQuestionIndex();
        if (index < 0 || index >= questions.size()) {
            throw ApiException.conflict("No hay una pregunta activa");
        }
        return questions.get(index);
    }

    private void finishInternal(TriviaSession session) {
        Instant now = Instant.now();
        session.setStatus(SessionStatus.FINISHED);
        session.setQuestionOpen(false);
        session.setEndedAt(now);
        List<Question> questions = questionRepository.findByTrivia_IdOrderByPositionAsc(session.getTrivia().getId());
        List<SessionParticipant> participants = participantRepository.findBySessionOrdered(session.getId());
        List<Result> results = new ArrayList<>();
        for (SessionParticipant p : participants) {
            p.setFinishedAt(now);
            List<ParticipantAnswer> answers = answerRepository.findByParticipant(p.getId());
            Instant start = session.getStartedAt() != null ? session.getStartedAt() : p.getJoinedAt();
            results.add(scoringService.buildResult(p, questions, answers, start, now));
        }
        results.sort((a, b) -> Integer.compare(b.getScore(), a.getScore()));
        int rank = 0;
        Integer previous = null;
        for (int i = 0; i < results.size(); i++) {
            Result r = results.get(i);
            if (previous == null || r.getScore() != previous) {
                rank = i + 1;
                previous = r.getScore();
            }
            r.setRankPosition(rank);
        }
        resultRepository.saveAll(results);
        resultRepository.flush();
    }

    private TriviaSession getHosted(Long sessionId, AuthUser current) {
        TriviaSession session = sessionRepository.findById(sessionId)
                .filter(s -> s.getMode() == SessionMode.GROUP)
                .orElseThrow(() -> ApiException.notFound("Partida no encontrada"));
        if (!current.isAdmin() && !session.isHostedBy(current.getId())) {
            throw ApiException.forbidden("Solo el docente anfitrión puede controlar la partida");
        }
        return session;
    }

    private static void requireInProgress(TriviaSession session) {
        if (session.getStatus() != SessionStatus.IN_PROGRESS) {
            throw ApiException.conflict("La partida no está en curso");
        }
    }
}
