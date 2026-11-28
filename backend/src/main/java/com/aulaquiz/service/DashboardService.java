package com.aulaquiz.service;

import com.aulaquiz.dto.DashboardDtos.StudentDashboardDto;
import com.aulaquiz.dto.DashboardDtos.StudentStatsDto;
import com.aulaquiz.dto.DashboardDtos.TeacherDashboardDto;
import com.aulaquiz.dto.DashboardDtos.TeacherStatsDto;
import com.aulaquiz.dto.ResultDtos.ResultSummaryDto;
import com.aulaquiz.dto.TriviaDtos.TriviaSummaryDto;
import com.aulaquiz.entity.TriviaStatus;
import com.aulaquiz.repository.ResultRepository;
import com.aulaquiz.repository.TriviaRepository;
import com.aulaquiz.repository.TriviaSessionRepository;
import com.aulaquiz.security.AuthUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DashboardService {

    private final TriviaRepository triviaRepository;
    private final TriviaSessionRepository sessionRepository;
    private final ResultRepository resultRepository;
    private final TriviaService triviaService;
    private final ResultService resultService;

    public DashboardService(TriviaRepository triviaRepository, TriviaSessionRepository sessionRepository,
                            ResultRepository resultRepository, TriviaService triviaService,
                            ResultService resultService) {
        this.triviaRepository = triviaRepository;
        this.sessionRepository = sessionRepository;
        this.resultRepository = resultRepository;
        this.triviaService = triviaService;
        this.resultService = resultService;
    }

    @Transactional(readOnly = true)
    public TeacherDashboardDto teacher(AuthUser current) {
        Long id = current.getId();
        TeacherStatsDto stats = new TeacherStatsDto(
                triviaRepository.countByOwner_Id(id),
                triviaRepository.countByOwner_IdAndStatus(id, TriviaStatus.PUBLISHED),
                triviaRepository.countByOwner_IdAndStatus(id, TriviaStatus.DRAFT),
                sessionRepository.countFinishedByTriviaOwner(id),
                resultRepository.countByTriviaOwner(id),
                resultRepository.countDistinctStudentsByTriviaOwner(id),
                round(resultRepository.averagePercentageByTriviaOwner(id)));
        List<TriviaSummaryDto> recent = triviaService.findMine(current).stream().limit(4).toList();
        return new TeacherDashboardDto(stats, recent, resultService.teacherActivity(current, 6));
    }

    @Transactional(readOnly = true)
    public StudentDashboardDto student(AuthUser current) {
        Long id = current.getId();
        List<ResultSummaryDto> results = resultService.myResults(current);
        StudentStatsDto stats = new StudentStatsDto(
                resultRepository.countByUser_Id(id),
                round(resultRepository.averagePercentageByUser(id)),
                resultRepository.maxScoreByUser(id),
                resultRepository.totalScoreByUser(id),
                triviaRepository.countByStatus(TriviaStatus.PUBLISHED));
        return new StudentDashboardDto(stats, results.stream().limit(5).toList());
    }

    static double round(Double value) {
        return value == null ? 0 : Math.round(value * 10.0) / 10.0;
    }
}
