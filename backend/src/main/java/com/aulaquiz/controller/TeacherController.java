package com.aulaquiz.controller;

import com.aulaquiz.dto.DashboardDtos.TeacherDashboardDto;
import com.aulaquiz.dto.SessionDtos.SessionSummaryDto;
import com.aulaquiz.security.AuthUser;
import com.aulaquiz.service.DashboardService;
import com.aulaquiz.service.ResultService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/teacher")
public class TeacherController {

    private final DashboardService dashboardService;
    private final ResultService resultService;

    public TeacherController(DashboardService dashboardService, ResultService resultService) {
        this.dashboardService = dashboardService;
        this.resultService = resultService;
    }

    @GetMapping("/dashboard")
    public TeacherDashboardDto dashboard(@AuthenticationPrincipal AuthUser user) {
        return dashboardService.teacher(user);
    }

    @GetMapping("/activity")
    public List<SessionSummaryDto> activity(@AuthenticationPrincipal AuthUser user) {
        return resultService.teacherActivity(user, 0);
    }
}
