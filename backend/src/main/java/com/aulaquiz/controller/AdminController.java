package com.aulaquiz.controller;

import com.aulaquiz.dto.AuthDtos.UserDto;
import com.aulaquiz.dto.DashboardDtos.AdminStatsDto;
import com.aulaquiz.dto.DashboardDtos.ChangeRoleRequest;
import com.aulaquiz.dto.DashboardDtos.ChangeStatusRequest;
import com.aulaquiz.dto.DashboardDtos.PageDto;
import com.aulaquiz.entity.RoleName;
import com.aulaquiz.security.AuthUser;
import com.aulaquiz.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/stats")
    public AdminStatsDto stats() {
        return adminService.stats();
    }

    @GetMapping("/users")
    public PageDto<UserDto> users(@RequestParam(defaultValue = "") String search,
                                  @RequestParam(required = false) RoleName role,
                                  @RequestParam(defaultValue = "0") int page,
                                  @RequestParam(defaultValue = "10") int size) {
        return adminService.users(search, role, page, size);
    }

    @PatchMapping("/users/{id}/role")
    public UserDto changeRole(@PathVariable Long id, @Valid @RequestBody ChangeRoleRequest request,
                              @AuthenticationPrincipal AuthUser user) {
        return adminService.changeRole(id, request.role(), user);
    }

    @PatchMapping("/users/{id}/status")
    public UserDto changeStatus(@PathVariable Long id, @Valid @RequestBody ChangeStatusRequest request,
                                @AuthenticationPrincipal AuthUser user) {
        return adminService.changeStatus(id, request.active(), user);
    }
}
