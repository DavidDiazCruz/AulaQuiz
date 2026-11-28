package com.aulaquiz.service;

import com.aulaquiz.dto.PlayDtos.PublicQuestionDto;
import com.aulaquiz.dto.SessionDtos.MyStatusDto;
import com.aulaquiz.dto.SessionDtos.ParticipantDto;
import com.aulaquiz.dto.SessionDtos.RevealDto;
import com.aulaquiz.dto.SessionDtos.SessionStateDto;
import com.aulaquiz.entity.AnswerOption;
import com.aulaquiz.entity.ParticipantAnswer;
import com.aulaquiz.entity.Question;
import com.aulaquiz.entity.Result;
import com.aulaquiz.entity.SessionParticipant;
import com.aulaquiz.entity.SessionStatus;
import com.aulaquiz.entity.TriviaSession;
import com.aulaquiz.repository.ParticipantAnswerRepository;
import com.aulaquiz.repository.QuestionRepository;
import com.aulaquiz.repository.ResultRepository;
import com.aulaquiz.repository.SessionParticipantRepository;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Construye la vista de una partida grupal. La versión difundida nunca incluye la respuesta correcta
 * mientras la pregunta está abierta. Debe invocarse dentro de una transacción.
 */
@Component
public class SessionStateAssembler {

    private final QuestionRepository questionRepository;
    private final SessionParticipantRepository participantRepository;
    private final ParticipantAnswerRepository answerRepository;
    private final ResultRepository resultRepository;

    public SessionStateAssembler(QuestionRepository questionRepository,
                                 SessionParticipantRepository participantRepository,
                                 ParticipantAnswerRepository answerRepository, ResultRepository resultRepository) {
        this.questionRepository = questionRepository;
        this.participantRepository = participantRepository;
        this.answerRepository = answerRepository;
        this.resultRepository = resultRepository;
    }

    public SessionStateDto build(TriviaSession session, String event) {
        return build(session, event, null);
    }

    public SessionStateDto build(TriviaSession session, String event, Long viewerUserId) {
        List<SessionParticipant> participants = participantRepository.findBySessionOrdered(session.getId());
        int index = session.getCurrentQuestionIndex();
        Question current = null;
        List<ParticipantAnswer> currentAnswers = List.of();
        if (index >= 0) {
            List<Question> questions = questionRepository.findByTrivia_IdOrderByPositionAsc(session.getTrivia().getId());
            if (index < questions.size()) {
                current = questions.get(index);
                currentAnswers = answerRepository.findBySessionAndQuestion(session.getId(), current.getId());
            }
        }
        Set<Long> answeredIds = currentAnswers.stream().map(a -> a.getParticipant().getId()).collect(Collectors.toSet());

        List<ParticipantDto> participantDtos = new ArrayList<>();
        int rank = 0;
        Integer previousScore = null;
        for (int i = 0; i < participants.size(); i++) {
            SessionParticipant p = participants.get(i);
            if (previousScore == null || p.getScore() != previousScore) {
                rank = i + 1;
                previousScore = p.getScore();
            }
            participantDtos.add(new ParticipantDto(p.getId(), p.getUser().getId(), p.getNickname(), p.getScore(),
                    rank, answeredIds.contains(p.getId())));
        }

        boolean inProgress = session.getStatus() == SessionStatus.IN_PROGRESS;
        boolean revealed = current != null && (!session.isQuestionOpen() || session.getStatus() == SessionStatus.FINISHED);
        RevealDto reveal = null;
        if (revealed) {
            Map<Long, Long> distribution = new LinkedHashMap<>();
            current.getOptions().forEach(o -> distribution.put(o.getId(), 0L));
            currentAnswers.stream().filter(a -> a.getSelectedOption() != null)
                    .forEach(a -> distribution.merge(a.getSelectedOption().getId(), 1L, Long::sum));
            reveal = new RevealDto(current.getId(), current.correctOption().map(AnswerOption::getId).orElse(null),
                    current.getExplanation(), distribution);
        }

        Instant startedAt = session.getQuestionStartedAt();
        Instant endsAt = (current != null && startedAt != null) ? startedAt.plusSeconds(current.getTimeLimitSeconds()) : null;

        MyStatusDto me = null;
        if (viewerUserId != null) {
            final Question q = current;
            final List<ParticipantAnswer> answers = currentAnswers;
            me = participants.stream().filter(p -> p.getUser().getId().equals(viewerUserId)).findFirst()
                    .map(p -> myStatus(p, q, answers, session.isQuestionOpen()))
                    .orElse(null);
        }

        return new SessionStateDto(event, session.getId(), session.getTrivia().getId(), session.getTrivia().getTitle(),
                session.getJoinCode(), session.getStatus().name(), session.getHost().getFullName(),
                session.getTotalQuestions(), index, session.isQuestionOpen() && inProgress,
                (current != null && session.getStatus() != SessionStatus.WAITING) ? PublicQuestionDto.from(current) : null,
                startedAt, endsAt, Instant.now(), answeredIds.size(), reveal, participantDtos, me);
    }

    private MyStatusDto myStatus(SessionParticipant p, Question current, List<ParticipantAnswer> answers,
                                 boolean questionOpen) {
        Optional<ParticipantAnswer> mine = answers.stream()
                .filter(a -> a.getParticipant().getId().equals(p.getId())).findFirst();
        Long selected = mine.map(a -> a.getSelectedOption() != null ? a.getSelectedOption().getId() : null).orElse(null);
        Boolean lastCorrect = null;
        Integer lastPoints = null;
        if (current != null && !questionOpen) {
            lastCorrect = mine.map(ParticipantAnswer::isCorrect).orElse(false);
            lastPoints = mine.map(ParticipantAnswer::getPointsAwarded).orElse(0);
        }
        Long resultId = resultRepository.findByParticipant_Id(p.getId()).map(Result::getId).orElse(null);
        return new MyStatusDto(p.getId(), p.getScore(), selected, lastCorrect, lastPoints, resultId);
    }
}
