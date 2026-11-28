package com.aulaquiz.dto;

import com.aulaquiz.dto.ResultDtos.ResultSummaryDto;
import com.aulaquiz.dto.SessionDtos.SessionSummaryDto;
import com.aulaquiz.dto.TriviaDtos.TriviaSummaryDto;
import com.aulaquiz.entity.RoleName;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public final class DashboardDtos {

    private DashboardDtos() {
    }

    public record TeacherStatsDto(long totalTrivias, long publishedTrivias, long draftTrivias,
                                  long finishedSessions, long totalParticipations, long distinctStudents,
                                  double averagePercentage) {
    }

    public record TeacherDashboardDto(TeacherStatsDto stats, List<TriviaSummaryDto> recentTrivias,
                                      List<SessionSummaryDto> recentActivity) {
    }

    public record StudentStatsDto(long completedActivities, double averagePercentage, int bestScore,
                                  long totalPoints, long availableActivities) {
    }

    public record StudentDashboardDto(StudentStatsDto stats, List<ResultSummaryDto> recentResults) {
    }

    public record AdminStatsDto(long totalUsers, long teachers, long students, long admins, long totalTrivias,
                                long publishedTrivias, long groupSessions, long individualSessions,
                                long totalResults, double averagePercentage) {
    }

    public record PageDto<T>(List<T> content, int page, int size, long totalElements, int totalPages) {
    }

    public record ChangeRoleRequest(@NotNull(message = "Selecciona un rol") RoleName role) {
    }

    public record ChangeStatusRequest(@NotNull(message = "Indica el estado") Boolean active) {
    }
}
