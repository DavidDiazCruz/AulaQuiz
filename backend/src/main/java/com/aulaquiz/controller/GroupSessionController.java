package com.aulaquiz.controller;

import com.aulaquiz.dto.PlayDtos.AnswerRequest;
import com.aulaquiz.dto.PlayDtos.JoinRequest;
import com.aulaquiz.dto.SessionDtos.CreateSessionRequest;
import com.aulaquiz.dto.SessionDtos.MyStatusDto;
import com.aulaquiz.dto.SessionDtos.SessionStateDto;
import com.aulaquiz.security.AuthUser;
import com.aulaquiz.service.GroupSessionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * Partidas grupales. Las acciones se envían por REST; los cambios de estado se difunden por WebSocket
 * en /topic/sessions/{id}.
 */
@RestController
@RequestMapping("/api/sessions")
public class GroupSessionController {

    private final GroupSessionService sessionService;

    public GroupSessionController(GroupSessionService sessionService) {
        this.sessionService = sessionService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('TEACHER','ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public SessionStateDto create(@Valid @RequestBody CreateSessionRequest request,
                                  @AuthenticationPrincipal AuthUser user) {
        return sessionService.create(request.triviaId(), user);
    }

    @PostMapping("/join")
    @PreAuthorize("hasRole('STUDENT')")
    public SessionStateDto join(@Valid @RequestBody JoinRequest request, @AuthenticationPrincipal AuthUser user) {
        return sessionService.join(request.code(), user);
    }

    @GetMapping("/{id}")
    public SessionStateDto state(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return sessionService.state(id, user);
    }

    @PostMapping("/{id}/start")
    @PreAuthorize("hasAnyRole('TEACHER','ADMIN')")
    public SessionStateDto start(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return sessionService.start(id, user);
    }

    @PostMapping("/{id}/close-question")
    @PreAuthorize("hasAnyRole('TEACHER','ADMIN')")
    public SessionStateDto closeQuestion(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return sessionService.closeQuestion(id, user);
    }

    @PostMapping("/{id}/next")
    @PreAuthorize("hasAnyRole('TEACHER','ADMIN')")
    public SessionStateDto next(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return sessionService.next(id, user);
    }

    @PostMapping("/{id}/finish")
    @PreAuthorize("hasAnyRole('TEACHER','ADMIN')")
    public SessionStateDto finish(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return sessionService.finish(id, user);
    }

    @PostMapping("/{id}/answers")
    @PreAuthorize("hasRole('STUDENT')")
    public MyStatusDto answer(@PathVariable Long id, @AuthenticationPrincipal AuthUser user,
                              @Valid @RequestBody AnswerRequest request) {
        return sessionService.answer(id, user, request);
    }
}
