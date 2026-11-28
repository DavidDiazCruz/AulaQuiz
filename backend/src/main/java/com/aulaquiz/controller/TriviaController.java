package com.aulaquiz.controller;

import com.aulaquiz.dto.TriviaDtos.QuestionDto;
import com.aulaquiz.dto.TriviaDtos.QuestionRequest;
import com.aulaquiz.dto.TriviaDtos.ReorderRequest;
import com.aulaquiz.dto.TriviaDtos.TriviaDetailDto;
import com.aulaquiz.dto.TriviaDtos.TriviaRequest;
import com.aulaquiz.dto.TriviaDtos.TriviaSummaryDto;
import com.aulaquiz.entity.TriviaStatus;
import com.aulaquiz.security.AuthUser;
import com.aulaquiz.service.QuestionService;
import com.aulaquiz.service.TriviaService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Gestión de trivias y preguntas (docentes y administradores). */
@RestController
@RequestMapping("/api/trivias")
public class TriviaController {

    private final TriviaService triviaService;
    private final QuestionService questionService;

    public TriviaController(TriviaService triviaService, QuestionService questionService) {
        this.triviaService = triviaService;
        this.questionService = questionService;
    }

    @GetMapping("/mine")
    public List<TriviaSummaryDto> mine(@AuthenticationPrincipal AuthUser user) {
        return triviaService.findMine(user);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TriviaDetailDto create(@AuthenticationPrincipal AuthUser user, @Valid @RequestBody TriviaRequest request) {
        return triviaService.create(user, request);
    }

    @GetMapping("/{id}")
    public TriviaDetailDto get(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return triviaService.getDetail(id, user);
    }

    @PutMapping("/{id}")
    public TriviaDetailDto update(@PathVariable Long id, @AuthenticationPrincipal AuthUser user,
                                  @Valid @RequestBody TriviaRequest request) {
        return triviaService.update(id, user, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        triviaService.delete(id, user);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/publish")
    public TriviaDetailDto publish(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return triviaService.publish(id, user);
    }

    @PostMapping("/{id}/draft")
    public TriviaDetailDto toDraft(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return triviaService.changeStatus(id, user, TriviaStatus.DRAFT);
    }

    @PostMapping("/{id}/archive")
    public TriviaDetailDto archive(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return triviaService.changeStatus(id, user, TriviaStatus.ARCHIVED);
    }

    @PostMapping("/{id}/questions")
    @ResponseStatus(HttpStatus.CREATED)
    public QuestionDto addQuestion(@PathVariable Long id, @AuthenticationPrincipal AuthUser user,
                                   @Valid @RequestBody QuestionRequest request) {
        return questionService.add(id, user, request);
    }

    @PutMapping("/{id}/questions/{questionId}")
    public QuestionDto updateQuestion(@PathVariable Long id, @PathVariable Long questionId,
                                      @AuthenticationPrincipal AuthUser user,
                                      @Valid @RequestBody QuestionRequest request) {
        return questionService.update(id, questionId, user, request);
    }

    @DeleteMapping("/{id}/questions/{questionId}")
    public ResponseEntity<Void> deleteQuestion(@PathVariable Long id, @PathVariable Long questionId,
                                               @AuthenticationPrincipal AuthUser user) {
        questionService.delete(id, questionId, user);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/questions/order")
    public TriviaDetailDto reorder(@PathVariable Long id, @AuthenticationPrincipal AuthUser user,
                                   @Valid @RequestBody ReorderRequest request) {
        return questionService.reorder(id, user, request.questionIds());
    }
}
