package com.aulaquiz.service;

import com.aulaquiz.dto.CategoryDtos.CategoryDto;
import com.aulaquiz.dto.TriviaDtos.QuestionDto;
import com.aulaquiz.dto.TriviaDtos.TriviaDetailDto;
import com.aulaquiz.dto.TriviaDtos.TriviaRequest;
import com.aulaquiz.dto.TriviaDtos.TriviaSummaryDto;
import com.aulaquiz.entity.SessionMode;
import com.aulaquiz.entity.SessionStatus;
import com.aulaquiz.entity.Trivia;
import com.aulaquiz.entity.TriviaStatus;
import com.aulaquiz.entity.User;
import com.aulaquiz.exception.ApiException;
import com.aulaquiz.repository.TriviaRepository;
import com.aulaquiz.repository.TriviaSessionRepository;
import com.aulaquiz.repository.UserRepository;
import com.aulaquiz.security.AuthUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class TriviaService {

    private static final List<SessionStatus> ACTIVE_STATUSES = List.of(SessionStatus.WAITING, SessionStatus.IN_PROGRESS);

    private final TriviaRepository triviaRepository;
    private final TriviaSessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final CategoryService categoryService;
    private final TriviaValidator validator;
    private final AccessCodeGenerator codeGenerator;

    public TriviaService(TriviaRepository triviaRepository, TriviaSessionRepository sessionRepository,
                         UserRepository userRepository, CategoryService categoryService, TriviaValidator validator,
                         AccessCodeGenerator codeGenerator) {
        this.triviaRepository = triviaRepository;
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
        this.categoryService = categoryService;
        this.validator = validator;
        this.codeGenerator = codeGenerator;
    }

    @Transactional(readOnly = true)
    public List<TriviaSummaryDto> findMine(AuthUser current) {
        List<Trivia> trivias = triviaRepository.findByOwnerWithCategory(current.getId());
        Map<Long, Long> counts = questionCounts(trivias.stream().map(Trivia::getId).toList());
        return trivias.stream().map(t -> TriviaSummaryDto.from(t, counts.getOrDefault(t.getId(), 0L))).toList();
    }

    @Transactional
    public TriviaDetailDto create(AuthUser current, TriviaRequest request) {
        User owner = userRepository.getReferenceById(current.getId());
        Trivia trivia = new Trivia(request.title().trim(), blankToNull(request.description()),
                categoryService.findOptional(request.categoryId()), owner);
        trivia.setAllowRetries(request.allowRetries() == null || request.allowRetries());
        triviaRepository.save(trivia);
        return toDetail(trivia);
    }

    @Transactional(readOnly = true)
    public TriviaDetailDto getDetail(Long id, AuthUser current) {
        return toDetail(getManageable(id, current));
    }

    @Transactional
    public TriviaDetailDto update(Long id, AuthUser current, TriviaRequest request) {
        Trivia trivia = getManageable(id, current);
        trivia.setTitle(request.title().trim());
        trivia.setDescription(blankToNull(request.description()));
        trivia.setCategory(categoryService.findOptional(request.categoryId()));
        if (request.allowRetries() != null) {
            trivia.setAllowRetries(request.allowRetries());
        }
        return toDetail(trivia);
    }

    @Transactional
    public void delete(Long id, AuthUser current) {
        Trivia trivia = getManageable(id, current);
        if (sessionRepository.existsByTrivia_Id(id)) {
            throw ApiException.conflict(
                    "Esta trivia ya tiene actividades y resultados registrados. Archívala para ocultarla sin perder el historial.");
        }
        triviaRepository.delete(trivia);
    }

    @Transactional
    public TriviaDetailDto publish(Long id, AuthUser current) {
        Trivia trivia = getManageable(id, current);
        validator.validateForPublish(trivia);
        if (trivia.getAccessCode() == null) {
            trivia.setAccessCode(codeGenerator.generateUniqueCode());
        }
        trivia.setStatus(TriviaStatus.PUBLISHED);
        trivia.setPublishedAt(Instant.now());
        return toDetail(trivia);
    }

    @Transactional
    public TriviaDetailDto changeStatus(Long id, AuthUser current, TriviaStatus target) {
        Trivia trivia = getManageable(id, current);
        if (target == TriviaStatus.PUBLISHED) {
            return publish(id, current);
        }
        if (sessionRepository.existsByTrivia_IdAndModeAndStatusIn(id, SessionMode.GROUP, ACTIVE_STATUSES)) {
            throw ApiException.conflict("No puedes cambiar el estado mientras hay una partida grupal en curso");
        }
        trivia.setStatus(target);
        return toDetail(trivia);
    }

    /** Devuelve la trivia si el usuario es su dueño o administrador. */
    public Trivia getManageable(Long id, AuthUser current) {
        Trivia trivia = triviaRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Trivia no encontrada"));
        if (!current.isAdmin() && !trivia.isOwnedBy(current.getId())) {
            throw ApiException.forbidden("Solo el docente que creó la trivia puede administrarla");
        }
        return trivia;
    }

    /** Impide modificar preguntas durante una partida grupal activa. */
    public void ensureEditable(Trivia trivia) {
        if (sessionRepository.existsByTrivia_IdAndModeAndStatusIn(trivia.getId(), SessionMode.GROUP, ACTIVE_STATUSES)) {
            throw ApiException.conflict("No puedes editar preguntas mientras hay una partida grupal en curso");
        }
    }

    public TriviaDetailDto toDetail(Trivia t) {
        List<QuestionDto> questions = t.getQuestions().stream().map(QuestionDto::from).toList();
        boolean hasActivity = t.getId() != null && sessionRepository.existsByTrivia_Id(t.getId());
        return new TriviaDetailDto(t.getId(), t.getTitle(), t.getDescription(), CategoryDto.from(t.getCategory()),
                t.getStatus().name(), t.getAccessCode(), t.isAllowRetries(), t.isDemo(), hasActivity,
                t.getPublishedAt(), t.getCreatedAt(), t.getUpdatedAt(), questions);
    }

    public Map<Long, Long> questionCounts(Collection<Long> triviaIds) {
        Map<Long, Long> counts = new HashMap<>();
        if (triviaIds.isEmpty()) {
            return counts;
        }
        for (Object[] row : triviaRepository.countQuestionsByTriviaIds(triviaIds)) {
            counts.put((Long) row[0], (Long) row[1]);
        }
        return counts;
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
