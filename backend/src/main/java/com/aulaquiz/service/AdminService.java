package com.aulaquiz.service;

import com.aulaquiz.dto.AuthDtos.UserDto;
import com.aulaquiz.dto.DashboardDtos.AdminStatsDto;
import com.aulaquiz.dto.DashboardDtos.PageDto;
import com.aulaquiz.entity.RoleName;
import com.aulaquiz.entity.SessionMode;
import com.aulaquiz.entity.TriviaStatus;
import com.aulaquiz.entity.User;
import com.aulaquiz.exception.ApiException;
import com.aulaquiz.repository.ResultRepository;
import com.aulaquiz.repository.TriviaRepository;
import com.aulaquiz.repository.TriviaSessionRepository;
import com.aulaquiz.repository.UserRepository;
import com.aulaquiz.security.AuthUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final TriviaRepository triviaRepository;
    private final TriviaSessionRepository sessionRepository;
    private final ResultRepository resultRepository;
    private final AuthService authService;

    public AdminService(UserRepository userRepository, TriviaRepository triviaRepository,
                        TriviaSessionRepository sessionRepository, ResultRepository resultRepository,
                        AuthService authService) {
        this.userRepository = userRepository;
        this.triviaRepository = triviaRepository;
        this.sessionRepository = sessionRepository;
        this.resultRepository = resultRepository;
        this.authService = authService;
    }

    @Transactional(readOnly = true)
    public AdminStatsDto stats() {
        return new AdminStatsDto(
                userRepository.count(),
                userRepository.countByRole_Name(RoleName.ROLE_TEACHER),
                userRepository.countByRole_Name(RoleName.ROLE_STUDENT),
                userRepository.countByRole_Name(RoleName.ROLE_ADMIN),
                triviaRepository.count(),
                triviaRepository.countByStatus(TriviaStatus.PUBLISHED),
                sessionRepository.countByMode(SessionMode.GROUP),
                sessionRepository.countByMode(SessionMode.INDIVIDUAL),
                resultRepository.count(),
                DashboardService.round(resultRepository.averagePercentage()));
    }

    @Transactional(readOnly = true)
    public PageDto<UserDto> users(String search, RoleName role, int page, int size) {
        String term = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        int safeSize = Math.min(Math.max(size, 1), 50);
        Page<User> result = userRepository.search(term, role,
                PageRequest.of(Math.max(page, 0), safeSize, Sort.by(Sort.Direction.DESC, "createdAt")));
        return new PageDto<>(result.getContent().stream().map(UserDto::from).toList(), result.getNumber(),
                result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Transactional
    public UserDto changeRole(Long userId, RoleName role, AuthUser current) {
        if (userId.equals(current.getId())) {
            throw ApiException.badRequest("No puedes cambiar tu propio rol");
        }
        User user = authService.getUser(userId);
        user.setRole(authService.findRole(role));
        return UserDto.from(user);
    }

    @Transactional
    public UserDto changeStatus(Long userId, boolean active, AuthUser current) {
        if (userId.equals(current.getId())) {
            throw ApiException.badRequest("No puedes desactivar tu propia cuenta");
        }
        User user = authService.getUser(userId);
        user.setActive(active);
        return UserDto.from(user);
    }
}
