package com.aulaquiz.controller;

import com.aulaquiz.dto.ResultDtos.ResultDetailDto;
import com.aulaquiz.dto.ResultDtos.ResultSummaryDto;
import com.aulaquiz.dto.ResultDtos.SessionResultsDto;
import com.aulaquiz.security.AuthUser;
import com.aulaquiz.service.ResultService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/results")
public class ResultController {

    private final ResultService resultService;

    public ResultController(ResultService resultService) {
        this.resultService = resultService;
    }

    @GetMapping("/mine")
    public List<ResultSummaryDto> mine(@AuthenticationPrincipal AuthUser user) {
        return resultService.myResults(user);
    }

    @GetMapping("/{id}")
    public ResultDetailDto detail(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return resultService.detail(id, user);
    }

    @GetMapping("/sessions/{sessionId}")
    public SessionResultsDto session(@PathVariable Long sessionId, @AuthenticationPrincipal AuthUser user) {
        return resultService.sessionResults(sessionId, user);
    }
}
