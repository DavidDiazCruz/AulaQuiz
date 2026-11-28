package com.aulaquiz.service;

import com.aulaquiz.dto.ResultDtos.AnswerReviewDto;
import com.aulaquiz.dto.ResultDtos.RankingEntryDto;
import com.aulaquiz.dto.ResultDtos.ResultDetailDto;
import com.aulaquiz.dto.ResultDtos.ResultSummaryDto;
import com.aulaquiz.dto.ResultDtos.SessionResultsDto;
import com.aulaquiz.dto.SessionDtos.SessionSummaryDto;
import com.aulaquiz.entity.AnswerOption;
import com.aulaquiz.entity.ParticipantAnswer;
import com.aulaquiz.entity.Question;
import com.aulaquiz.entity.Result;
import com.aulaquiz.entity.TriviaSession;
import com.aulaquiz.exception.ApiException;
import com.aulaquiz.repository.ParticipantAnswerRepository;
import com.aulaquiz.repository.QuestionRepository;
import com.aulaquiz.repository.ResultRepository;
import com.aulaquiz.repository.SessionParticipantRepository;
import com.aulaquiz.repository.TriviaSessionRepository;
import com.aulaquiz.security.AuthUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ResultService {

    private final ResultRepository resultRepository;
    private final ParticipantAnswerRepository answerRepository;
    private final QuestionRepository questionRepository;
    private final TriviaSessionRepository sessionRepository;
    private final SessionParticipantRepository participantRepository;

    public ResultService(ResultRepository resultRepository, ParticipantAnswerRepository answerRepository,
                         QuestionRepository questionRepository, TriviaSessionRepository sessionRepository,
                         SessionParticipantRepository participantRepository) {
        this.resultRepository = resultRepository;
        this.answerRepository = answerRepository;
        this.questionRepository = questionRepository;
        this.sessionRepository = sessionRepository;
        this.participantRepository = participantRepository;
    }

    @Transactional(readOnly = true)
    public List<ResultSummaryDto> myResults(AuthUser current) {
        return resultRepository.findByUserWithTrivia(current.getId()).stream().map(ResultSummaryDto::from).toList();
    }

    @Transactional(readOnly = true)
    public ResultDetailDto detail(Long resultId, AuthUser current) {
        Result result = resultRepository.findById(resultId)
                .orElseThrow(() -> ApiException.notFound("Resultado no encontrado"));
        boolean isOwner = result.getUser().getId().equals(current.getId());
        boolean isTeacher = result.getTrivia().isOwnedBy(current.getId()) || result.getSession().isHostedBy(current.getId());
        if (!isOwner && !isTeacher && !current.isAdmin()) {
            throw ApiException.forbidden("No tienes acceso a este resultado");
        }
        List<Question> questions = questionRepository.findByTrivia_IdOrderByPositionAsc(result.getTrivia().getId());
        Map<Long, ParticipantAnswer> answers = answerRepository.findByParticipant(result.getParticipant().getId())
                .stream().collect(Collectors.toMap(a -> a.getQuestion().getId(), Function.identity()));
        List<AnswerReviewDto> review = questions.stream().map(q -> {
            ParticipantAnswer a = answers.get(q.getId());
            String correctText = q.correctOption().map(AnswerOption::getText).orElse(null);
            boolean answered = a != null && a.getSelectedOption() != null;
            return new AnswerReviewDto(q.getId(), q.getPosition() + 1, q.getText(),
                    answered ? a.getSelectedOption().getText() : null, correctText,
                    a != null && a.isCorrect(), answered, a != null ? a.getPointsAwarded() : 0,
                    a != null ? a.getResponseTimeMs() : null, q.getExplanation());
        }).toList();
        return new ResultDetailDto(ResultSummaryDto.from(result), result.getParticipant().getNickname(), review);
    }

    @Transactional(readOnly = true)
    public SessionResultsDto sessionResults(Long sessionId, AuthUser current) {
        TriviaSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> ApiException.notFound("Actividad no encontrada"));
        boolean allowed = current.isAdmin() || session.isHostedBy(current.getId())
                || session.getTrivia().isOwnedBy(current.getId())
                || participantRepository.existsBySession_IdAndUser_Id(sessionId, current.getId());
        if (!allowed) {
            throw ApiException.forbidden("No tienes acceso a esta actividad");
        }
        boolean canSeeDetails = current.isAdmin() || session.isHostedBy(current.getId())
                || session.getTrivia().isOwnedBy(current.getId());
        List<RankingEntryDto> ranking = resultRepository.findBySessionOrdered(sessionId).stream()
                .map(r -> new RankingEntryDto(
                        canSeeDetails || r.getUser().getId().equals(current.getId()) ? r.getId() : null,
                        r.getRankPosition() != null ? r.getRankPosition() : 1, r.getParticipant().getNickname(),
                        r.getScore(), r.getCorrectCount(), r.getTotalQuestions(), r.getPercentage(),
                        r.getDurationSeconds()))
                .toList();
        return new SessionResultsDto(session.getId(), session.getTrivia().getId(), session.getTrivia().getTitle(),
                session.getMode().name(), session.getStatus().name(), session.getStartedAt(), session.getEndedAt(),
                ranking);
    }

    /** Actividades (individuales y grupales) realizadas sobre las trivias del docente. */
    @Transactional(readOnly = true)
    public List<SessionSummaryDto> teacherActivity(AuthUser current, int limit) {
        List<TriviaSession> sessions = sessionRepository.findByTriviaOwner(current.getId());
        if (limit > 0 && sessions.size() > limit) {
            sessions = sessions.subList(0, limit);
        }
        List<Long> ids = sessions.stream().map(TriviaSession::getId).toList();
        Map<Long, Long> counts = new HashMap<>();
        Map<Long, Double> averages = new HashMap<>();
        if (!ids.isEmpty()) {
            participantRepository.countBySessionIds(ids).forEach(r -> counts.put((Long) r[0], (Long) r[1]));
            resultRepository.averagePercentageBySessionIds(ids)
                    .forEach(r -> averages.put((Long) r[0], r[1] == null ? null : ((Number) r[1]).doubleValue()));
        }
        return sessions.stream().map(s -> new SessionSummaryDto(s.getId(), s.getTrivia().getId(),
                s.getTrivia().getTitle(), s.getMode().name(), s.getStatus().name(), s.getJoinCode(),
                s.getHost().getFullName(), counts.getOrDefault(s.getId(), 0L), averages.get(s.getId()),
                s.getCreatedAt(), s.getEndedAt())).toList();
    }
}
