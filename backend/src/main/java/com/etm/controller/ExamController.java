package com.etm.controller;

import com.etm.dto.request.CreateExamRequest;
import com.etm.dto.request.UpdateExamRequest;
import com.etm.dto.response.ExamResponse;
import com.etm.dto.response.PageResponse;
import com.etm.dto.response.QuestionResponse;
import com.etm.service.ExamService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ExamController {

    @Autowired
    private ExamService examService;

    @PostMapping("/exams")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<ExamResponse> createExam(@Valid @RequestBody CreateExamRequest request) {
        return new ResponseEntity<>(examService.createExam(request), HttpStatus.CREATED);
    }

    @GetMapping("/classes/{classId}/exams")
    public ResponseEntity<PageResponse<ExamResponse>> getExamsByClassroom(
            @PathVariable Long classId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(examService.getExamsByClassroom(classId, PageRequest.of(page, size)));
    }

    @GetMapping("/exams/{id}")
    public ResponseEntity<ExamResponse> getExamById(@PathVariable Long id) {
        return ResponseEntity.ok(examService.getExamById(id));
    }

    @PutMapping("/exams/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<ExamResponse> updateExam(@PathVariable Long id, @Valid @RequestBody UpdateExamRequest request) {
        return ResponseEntity.ok(examService.updateExam(id, request));
    }

    @DeleteMapping("/exams/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<Void> deleteExam(@PathVariable Long id) {
        examService.deleteExam(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/exams/{id}/publish")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<Void> publishExam(@PathVariable Long id) {
        examService.publishExam(id);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/exams/{id}/close")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<Void> closeExam(@PathVariable Long id) {
        examService.closeExam(id);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/exams/{id}/questions")
    public ResponseEntity<List<QuestionResponse>> getQuestions(@PathVariable Long id, Authentication authentication) {
        if (authentication == null) {
            authentication = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        }
        boolean isTeacherOrAdmin = false;
        if (authentication != null && authentication.getAuthorities() != null) {
            isTeacherOrAdmin = authentication.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals("ROLE_TEACHER") || a.getAuthority().equals("ROLE_ADMIN"));
        }
        return ResponseEntity.ok(examService.getQuestions(id, isTeacherOrAdmin));
    }
}
