package com.etm.controller;

import com.etm.dto.request.CreateLessonRequest;
import com.etm.dto.request.CreateScheduleRequest;
import com.etm.dto.request.UpdateLessonRequest;
import com.etm.dto.request.UpdateScheduleRequest;
import com.etm.dto.response.LessonResponse;
import com.etm.dto.response.PageResponse;
import com.etm.dto.response.ScheduleResponse;
import com.etm.model.Role;
import com.etm.model.User;
import com.etm.repository.UserRepository;
import com.etm.service.LessonService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class LessonController {

    @Autowired
    private LessonService lessonService;
    
    @Autowired
    private UserRepository userRepository;

    @PostMapping("/classes/{classId}/lessons")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<LessonResponse> createLesson(@PathVariable Long classId, @Valid @RequestBody CreateLessonRequest request) {
        return new ResponseEntity<>(lessonService.createLesson(classId, request), HttpStatus.CREATED);
    }

    @GetMapping("/classes/{classId}/lessons")
    public ResponseEntity<PageResponse<LessonResponse>> getLessonsByClassroom(
            @PathVariable Long classId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(lessonService.getLessonsByClassroom(classId, PageRequest.of(page, size)));
    }

    @GetMapping("/lessons/{id}")
    public ResponseEntity<LessonResponse> getLessonById(@PathVariable Long id) {
        return ResponseEntity.ok(lessonService.getLessonById(id));
    }

    @PutMapping("/lessons/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<LessonResponse> updateLesson(@PathVariable Long id, @Valid @RequestBody UpdateLessonRequest request) {
        return ResponseEntity.ok(lessonService.updateLesson(id, request));
    }

    @DeleteMapping("/lessons/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<Void> deleteLesson(@PathVariable Long id) {
        lessonService.deleteLesson(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/lessons/{lessonId}/schedule")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<ScheduleResponse> createSchedule(@PathVariable Long lessonId, @Valid @RequestBody CreateScheduleRequest request) {
        if (!request.getLessonId().equals(lessonId)) {
            request.setLessonId(lessonId);
        }
        return new ResponseEntity<>(lessonService.createSchedule(request), HttpStatus.CREATED);
    }

    @PutMapping("/schedules/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<ScheduleResponse> updateSchedule(@PathVariable Long id, @Valid @RequestBody UpdateScheduleRequest request) {
        return ResponseEntity.ok(lessonService.updateSchedule(id, request));
    }

    @GetMapping("/classes/{classId}/schedules")
    public ResponseEntity<List<ScheduleResponse>> getSchedulesByClassroom(@PathVariable Long classId) {
        return ResponseEntity.ok(lessonService.getSchedulesByClassroom(classId));
    }

    @GetMapping("/schedules/upcoming")
    public ResponseEntity<List<ScheduleResponse>> getUpcomingSchedules(@AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        return ResponseEntity.ok(lessonService.getUpcomingSchedules(user.getId(), user.getRole()));
    }

    @GetMapping("/schedules/room/{roomId}")
    public ResponseEntity<ScheduleResponse> getScheduleByRoomId(@PathVariable String roomId) {
        return ResponseEntity.ok(lessonService.getScheduleByRoomId(roomId));
    }
}
