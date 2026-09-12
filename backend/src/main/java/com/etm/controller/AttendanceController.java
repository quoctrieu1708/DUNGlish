package com.etm.controller;

import com.etm.dto.response.AttendanceResponse;
import com.etm.model.User;
import com.etm.repository.UserRepository;
import com.etm.service.AttendanceService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    @Autowired
    private AttendanceService attendanceService;

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/join")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> joinRoom(
            @RequestParam(required = false) Long scheduleId,
            @RequestParam(required = false) String roomId,
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (user.getRole() == com.etm.model.Role.STUDENT) {
            attendanceService.joinRoom(scheduleId, roomId, user.getId());
        }
        return ResponseEntity.ok().build();
    }

    @PostMapping("/leave")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> leaveRoom(
            @RequestParam(required = false) Long scheduleId,
            @RequestParam(required = false) String roomId,
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (user.getRole() == com.etm.model.Role.STUDENT) {
            attendanceService.leaveRoom(scheduleId, roomId, user.getId());
        }
        return ResponseEntity.ok().build();
    }

    @GetMapping("/schedule/{scheduleId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<List<AttendanceResponse>> getScheduleAttendance(@PathVariable Long scheduleId) {
        return ResponseEntity.ok(attendanceService.getAttendanceBySchedule(scheduleId));
    }
}
