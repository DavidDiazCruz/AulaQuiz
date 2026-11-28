package com.aulaquiz.service;

import com.aulaquiz.dto.TriviaDtos.OptionRequest;
import com.aulaquiz.dto.TriviaDtos.QuestionDto;
import com.aulaquiz.dto.TriviaDtos.QuestionRequest;
import com.aulaquiz.dto.TriviaDtos.TriviaDetailDto;
import com.aulaquiz.entity.AnswerOption;
import com.aulaquiz.entity.Question;
import com.aulaquiz.entity.QuestionType;
import com.aulaquiz.entity.Trivia;
import com.aulaquiz.entity.TriviaStatus;
import com.aulaquiz.exception.ApiException;
import com.aulaquiz.repository.QuestionRepository;
import com.aulaquiz.security.AuthUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class QuestionService {

    private static final String TRUE_TEXT = "Verdadero";
    private static final String FALSE_TEXT = "Falso";

    private final QuestionRepository questionRepository;
    private final TriviaService triviaService;
    private final TriviaValidator validator;

    public QuestionService(QuestionRepository questionRepository, TriviaService triviaService, TriviaValidator validator) {
        this.questionRepository = questionRepository;
        this.triviaService = triviaService;
        this.validator = validator;
    }

    @Transactional
    public QuestionDto add(Long triviaId, AuthUser current, QuestionRequest request) {
        Trivia trivia = triviaService.getManageable(triviaId, current);
        triviaService.ensureEditable(trivia);
        validator.validateQuestion(request);
        Question question = new Question();
        question.setPosition(questionRepository.findMaxPosition(triviaId) + 1);
        applyFields(question, request);
        applyOptions(question, request);
        trivia.addQuestion(question);
        questionRepository.save(question);
        return QuestionDto.from(question);
    }

    @Transactional
    public QuestionDto update(Long triviaId, Long questionId, AuthUser current, QuestionRequest request) {
        Trivia trivia = triviaService.getManageable(triviaId, current);
        triviaService.ensureEditable(trivia);
        validator.validateQuestion(request);
        Question question = getQuestion(triviaId, questionId);
        applyFields(question, request);
        applyOptions(question, request);
        return QuestionDto.from(question);
    }

    @Transactional
    public void delete(Long triviaId, Long questionId, AuthUser current) {
        Trivia trivia = triviaService.getManageable(triviaId, current);
        triviaService.ensureEditable(trivia);
        Question question = getQuestion(triviaId, questionId);
        if (trivia.getStatus() == TriviaStatus.PUBLISHED && trivia.getQuestions().size() <= 1) {
            throw ApiException.conflict("Una trivia publicada debe conservar al menos una pregunta. Pásala a borrador primero.");
        }
        trivia.getQuestions().remove(question);
        renumber(trivia.getQuestions());
    }

    @Transactional
    public TriviaDetailDto reorder(Long triviaId, AuthUser current, List<Long> orderedIds) {
        Trivia trivia = triviaService.getManageable(triviaId, current);
        triviaService.ensureEditable(trivia);
        Map<Long, Question> byId = trivia.getQuestions().stream()
                .collect(Collectors.toMap(Question::getId, Function.identity()));
        if (orderedIds.size() != byId.size() || !byId.keySet().equals(new HashSet<>(orderedIds))) {
            throw ApiException.badRequest("La lista de preguntas para ordenar no coincide con la trivia");
        }
        for (int i = 0; i < orderedIds.size(); i++) {
            byId.get(orderedIds.get(i)).setPosition(i);
        }
        trivia.getQuestions().sort((a, b) -> Integer.compare(a.getPosition(), b.getPosition()));
        return triviaService.toDetail(trivia);
    }

    private Question getQuestion(Long triviaId, Long questionId) {
        return questionRepository.findByIdAndTrivia_Id(questionId, triviaId)
                .orElseThrow(() -> ApiException.notFound("Pregunta no encontrada en esta trivia"));
    }

    private void applyFields(Question question, QuestionRequest request) {
        question.setType(request.type());
        question.setText(request.text().trim());
        question.setTimeLimitSeconds(request.timeLimitSeconds());
        question.setPoints(request.points() == null ? 1000 : request.points());
        question.setImageUrl(blankToNull(request.imageUrl()));
        question.setVideoUrl(blankToNull(request.videoUrl()));
        question.setResourceUrl(blankToNull(request.resourceUrl()));
        question.setExplanation(blankToNull(request.explanation()));
    }

    /**
     * Sincroniza las opciones conservando los identificadores existentes (para no romper
     * respuestas ya registradas). La restricción de "una sola correcta" se verifica al confirmar.
     */
    private void applyOptions(Question question, QuestionRequest request) {
        List<OptionRequest> incoming = new ArrayList<>(request.options());
        if (request.type() == QuestionType.TRUE_FALSE) {
            boolean trueIsCorrect = incoming.get(0).correct();
            incoming = List.of(
                    new OptionRequest(incoming.get(0).id(), TRUE_TEXT, trueIsCorrect),
                    new OptionRequest(incoming.get(1).id(), FALSE_TEXT, !trueIsCorrect));
        }
        Map<Long, AnswerOption> existing = question.getOptions().stream()
                .filter(o -> o.getId() != null)
                .collect(Collectors.toMap(AnswerOption::getId, Function.identity()));
        List<AnswerOption> result = new ArrayList<>();
        for (int i = 0; i < incoming.size(); i++) {
            OptionRequest req = incoming.get(i);
            AnswerOption option = req.id() != null ? existing.remove(req.id()) : null;
            if (option == null) {
                option = new AnswerOption();
                option.setQuestion(question);
            }
            option.setText(req.text().trim());
            option.setCorrect(req.correct());
            option.setPosition(i);
            result.add(option);
        }
        question.getOptions().clear();
        question.getOptions().addAll(result);
    }

    private static void renumber(List<Question> questions) {
        questions.sort((a, b) -> Integer.compare(a.getPosition(), b.getPosition()));
        for (int i = 0; i < questions.size(); i++) {
            questions.get(i).setPosition(i);
        }
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
