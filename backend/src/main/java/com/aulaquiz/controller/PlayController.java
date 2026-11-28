package com.aulaquiz.controller;

import com.aulaquiz.dto.DashboardDtos.StudentDashboardDto;
import com.aulaquiz.dto.PlayDtos.AnswerFeedbackDto;
import com.aulaquiz.dto.PlayDtos.AnswerRequest;
import com.aulaquiz.dto.PlayDtos.AttemptStateDto;
import com.aulaquiz.dto.PlayDtos.JoinRequest;
import com.aulaquiz.dto.PlayDtos.JoinTargetDto;
import com.aulaquiz.dto.TriviaDtos.AvailableTriviaDto;
import com.aulaquiz.security.AuthUser;
import com.aulaquiz.service.DashboardService;
import com.aulaquiz.service.IndividualPlayService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Participación de estudiantes: catálogo, códigos y modo individual. */
@RestController
@RequestMapping("/api")
public class PlayController {

    private final IndividualPlayService playService;
    private final DashboardService dashboardService;

    public PlayController(IndividualPlayService playService, DashboardService dashboardService) {
        this.playService = playService;
        this.dashboardService = dashboardService;
    }

    @GetMapping("/student/dashboard")
    public StudentDashboardDto dashboard(@AuthenticationPrincipal AuthUser user) {
        return dashboardService.student(user);
    }

    @GetMapping("/play/trivias")
    public List<AvailableTriviaDto> available(@AuthenticationPrincipal AuthUser user) {
        return playService.availableTrivias(user);
    }

    @PostMapping("/play/resolve-code")
    public JoinTargetDto resolve(@Valid @RequestBody JoinRequest request) {
        return playService.resolveCode(request.code());
    }

    @PostMapping("/play/trivias/{triviaId}/attempts")
    @ResponseStatus(HttpStatus.CREATED)
    public AttemptStateDto start(@PathVariable Long triviaId, @AuthenticationPrincipal AuthUser user) {
        return playService.start(triviaId, user);
    }

    @GetMapping("/play/attempts/{attemptId}")
    public AttemptStateDto state(@PathVariable Long attemptId, @AuthenticationPrincipal AuthUser user) {
        return playService.state(attemptId, user);
    }

    @PostMapping("/play/attempts/{attemptId}/answers")
    public AnswerFeedbackDto answer(@PathVariable Long attemptId, @AuthenticationPrincipal AuthUser user,
                                    @Valid @RequestBody AnswerRequest request) {
        return playService.answer(attemptId, user, request);
    }

    @PostMapping("/play/attempts/{attemptId}/finish")
    public AttemptStateDto finish(@PathVariable Long attemptId, @AuthenticationPrincipal AuthUser user) {
        return playService.finish(attemptId, user);
    }
}
