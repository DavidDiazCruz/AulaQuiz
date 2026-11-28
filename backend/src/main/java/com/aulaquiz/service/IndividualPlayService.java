package com.aulaquiz.service;

import com.aulaquiz.dto.CategoryDtos.CategoryDto;
import com.aulaquiz.dto.PlayDtos.AnswerFeedbackDto;
import com.aulaquiz.dto.PlayDtos.AnswerRequest;
import com.aulaquiz.dto.PlayDtos.AttemptStateDto;
import com.aulaquiz.dto.PlayDtos.JoinTargetDto;
import com.aulaquiz.dto.PlayDtos.PublicQuestionDto;
import com.aulaquiz.dto.TriviaDtos.AvailableTriviaDto;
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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Participación individual: el servidor controla qué pregunta está activa, cuándo se entregó,
 * valida el tiempo, corrige la respuesta y calcula el puntaje.
 */
@Service
public class IndividualPlayService {

    private final TriviaRepository triviaRepository;
    private final QuestionRepository questionRepository;
    private final TriviaSessionRepository sessionRepository;
    private final SessionParticipantRepository participantRepository;
    private final ParticipantAnswerRepository answerRepository;
    private final ResultRepository resultRepository;
    private final UserRepository userRepository;
    private final TriviaService triviaService;
    private final ScoringService scoringService;

    public IndividualPlayService(TriviaRepository triviaRepository, QuestionRepository questionRepository,
                                 TriviaSessionRepository sessionRepository,
                                 SessionParticipantRepository participantRepository,
                                 ParticipantAnswerRepository answerRepository, ResultRepository resultRepository,
                                 UserRepository userRepository, TriviaService triviaService,
                                 ScoringService scoringService) {
        this.triviaRepository = triviaRepository;
        this.questionRepository = questionRepository;
        this.sessionRepository = sessionRepository;
        this.participantRepository = participantRepository;
        this.answerRepository = answerRepository;
        this.resultRepository = resultRepository;
        this.userRepository = userRepository;
        this.triviaService = triviaService;
        this.scoringService = scoringService;
    }

    @Transactional(readOnly = true)
    public List<AvailableTriviaDto> availableTrivias(AuthUser current) {
        List<Trivia> trivias = triviaRepository.findByStatusWithCategory(TriviaStatus.PUBLISHED);
        Map<Long, Long> counts = triviaService.questionCounts(trivias.stream().map(Trivia::getId).toList());
        Set<Long> completed = new HashSet<>(resultRepository.findCompletedTriviaIds(current.getId(), SessionMode.INDIVIDUAL));
        return trivias.stream()
                .map(t -> new AvailableTriviaDto(t.getId(), t.getTitle(), t.getDescription(),
                        CategoryDto.from(t.getCategory()), counts.getOrDefault(t.getId(), 0L),
                        t.getOwner().getFullName(), t.isDemo(), t.isAllowRetries(), completed.contains(t.getId()),
                        t.getPublishedAt()))
                .filter(dto -> dto.questionCount() > 0)
                .toList();
    }

    /** Resuelve un código: primero partidas grupales activas, luego trivias publicadas. */
    @Transactional(readOnly = true)
    public JoinTargetDto resolveCode(String rawCode) {
        String code = AccessCodeGenerator.normalize(rawCode);
        if (code.length() < 4) {
            throw ApiException.badRequest("Ingresa un código válido");
        }
        var group = sessionRepository.findByJoinCodeAndModeAndStatusIn(code, SessionMode.GROUP,
                List.of(SessionStatus.WAITING, SessionStatus.IN_PROGRESS));
        if (group.isPresent()) {
            TriviaSession s = group.get();
            return new JoinTargetDto("GROUP", s.getTrivia().getId(), s.getId(), s.getTrivia().getTitle());
        }
        return triviaRepository.findByAccessCode(code)
                .filter(t -> t.getStatus() == TriviaStatus.PUBLISHED)
                .map(t -> new JoinTargetDto("INDIVIDUAL", t.getId(), null, t.getTitle()))
                .orElseThrow(() -> ApiException.notFound("No encontramos ninguna actividad activa con ese código"));
    }

    @Transactional
    public AttemptStateDto start(Long triviaId, AuthUser current) {
        Trivia trivia = triviaRepository.findById(triviaId)
                .filter(t -> t.getStatus() == TriviaStatus.PUBLISHED)
                .orElseThrow(() -> ApiException.notFound("La actividad no existe o no está disponible"));

        List<SessionParticipant> unfinished = participantRepository.findUnfinished(current.getId(), triviaId,
                SessionMode.INDIVIDUAL);
        if (!unfinished.isEmpty()) {
            return buildState(unfinished.get(0), true);
        }
        if (!trivia.isAllowRetries()
                && resultRepository.existsByUser_IdAndTrivia_IdAndSession_Mode(current.getId(), triviaId, SessionMode.INDIVIDUAL)) {
            throw ApiException.conflict("Ya completaste esta actividad y el docente no permite reintentos");
        }
        int total = (int) questionRepository.countByTrivia_Id(triviaId);
        if (total == 0) {
            throw ApiException.conflict("La actividad no tiene preguntas");
        }
        User student = userRepository.getReferenceById(current.getId());
        TriviaSession session = new TriviaSession(trivia, student, SessionMode.INDIVIDUAL, SessionStatus.IN_PROGRESS, total);
        session.setStartedAt(Instant.now());
        sessionRepository.save(session);
        SessionParticipant participant = new SessionParticipant(session, student, current.getFullName());
        participantRepository.save(participant);
        return buildState(participant, true);
    }

    @Transactional
    public AttemptStateDto state(Long attemptId, AuthUser current) {
        return buildState(getOwnAttempt(attemptId, current), true);
    }

    @Transactional
    public AnswerFeedbackDto answer(Long attemptId, AuthUser current, AnswerRequest request) {
        SessionParticipant participant = getOwnAttempt(attemptId, current);
        if (participant.getFinishedAt() != null) {
            throw ApiException.conflict("Esta actividad ya fue finalizada");
        }
        List<Question> questions = questionsOf(participant);
        int index = participant.getCurrentQuestionIndex();
        if (index >= questions.size()) {
            throw ApiException.conflict("No hay más preguntas por responder");
        }
        Question question = questions.get(index);
        if (!question.getId().equals(request.questionId())) {
            throw ApiException.conflict("Esta pregunta ya no está activa");
        }
        if (participant.getCurrentQuestionServedAt() == null) {
            throw ApiException.conflict("La pregunta aún no ha sido entregada");
        }
        if (answerRepository.existsByParticipant_IdAndQuestion_Id(participant.getId(), question.getId())) {
            throw ApiException.conflict("Ya respondiste esta pregunta");
        }

        long elapsed = Duration.between(participant.getCurrentQuestionServedAt(), Instant.now()).toMillis();
        boolean timedOut = !scoringService.isWithinTime(question, elapsed);
        AnswerOption selected = null;
        if (request.optionId() != null) {
            selected = question.getOptions().stream()
                    .filter(o -> o.getId().equals(request.optionId()))
                    .findFirst()
                    .orElseThrow(() -> ApiException.badRequest("La opción seleccionada no pertenece a esta pregunta"));
        }
        if (timedOut) {
            selected = null;
        }
        boolean correct = selected != null && selected.isCorrect();
        int points = scoringService.pointsFor(question, correct, elapsed);
        answerRepository.save(new ParticipantAnswer(participant, question, selected, correct, points,
                (int) Math.min(elapsed, Integer.MAX_VALUE)));
        participant.addScore(points);
        participant.setCurrentQuestionIndex(index + 1);
        participant.setCurrentQuestionServedAt(null);

        Long resultId = null;
        boolean finished = index + 1 >= questions.size();
        if (finished) {
            resultId = complete(participant, questions).getId();
        }
        Long correctOptionId = question.correctOption().map(AnswerOption::getId).orElse(null);
        return new AnswerFeedbackDto(correct, timedOut, selected != null ? selected.getId() : null, correctOptionId,
                points, participant.getScore(), question.getExplanation(), finished, resultId);
    }

    /** Finaliza la actividad (las preguntas restantes cuentan como no respondidas). */
    @Transactional
    public AttemptStateDto finish(Long attemptId, AuthUser current) {
        SessionParticipant participant = getOwnAttempt(attemptId, current);
        if (participant.getFinishedAt() == null) {
            complete(participant, questionsOf(participant));
        }
        return buildState(participant, false);
    }

    private Result complete(SessionParticipant participant, List<Question> questions) {
        Instant now = Instant.now();
        participant.setFinishedAt(now);
        participant.setCurrentQuestionServedAt(null);
        TriviaSession session = participant.getSession();
        session.setStatus(SessionStatus.FINISHED);
        session.setEndedAt(now);
        answerRepository.flush();
        List<ParticipantAnswer> answers = answerRepository.findByParticipant(participant.getId());
        Result result = scoringService.buildResult(participant, questions, answers, participant.getJoinedAt(), now);
        result.setRankPosition(1);
        return resultRepository.save(result);
    }

    private AttemptStateDto buildState(SessionParticipant participant, boolean serveIfNeeded) {
        TriviaSession session = participant.getSession();
        Trivia trivia = session.getTrivia();
        List<Question> questions = questionsOf(participant);
        int index = participant.getCurrentQuestionIndex();
        Instant now = Instant.now();

        if (participant.getFinishedAt() == null && index >= questions.size()) {
            complete(participant, questions);
        }
        if (participant.getFinishedAt() != null) {
            Long resultId = resultRepository.findByParticipant_Id(participant.getId()).map(Result::getId).orElse(null);
            return new AttemptStateDto(participant.getId(), trivia.getId(), trivia.getTitle(), questions.size(),
                    Math.min(index, questions.size()), participant.getScore(), true, null, null, null, now, resultId);
        }
        Question question = questions.get(index);
        if (participant.getCurrentQuestionServedAt() == null && serveIfNeeded) {
            participant.setCurrentQuestionServedAt(now);
        }
        Instant served = participant.getCurrentQuestionServedAt();
        Instant deadline = served != null ? served.plusSeconds(question.getTimeLimitSeconds()) : null;
        return new AttemptStateDto(participant.getId(), trivia.getId(), trivia.getTitle(), questions.size(), index,
                participant.getScore(), false, PublicQuestionDto.from(question), served, deadline, now, null);
    }

    private List<Question> questionsOf(SessionParticipant participant) {
        return questionRepository.findByTrivia_IdOrderByPositionAsc(participant.getSession().getTrivia().getId());
    }

    private SessionParticipant getOwnAttempt(Long attemptId, AuthUser current) {
        SessionParticipant participant = participantRepository.findById(attemptId)
                .orElseThrow(() -> ApiException.notFound("Intento no encontrado"));
        if (!participant.getUser().getId().equals(current.getId())
                || participant.getSession().getMode() != SessionMode.INDIVIDUAL) {
            throw ApiException.forbidden("Este intento no te pertenece");
        }
        return participant;
    }
}
