package com.etm.controller;

import com.etm.dto.request.GradeSubmissionRequest;
import com.etm.dto.request.SubmitAnswerRequest;
import com.etm.dto.response.AnswerResponse;
import com.etm.dto.response.PageResponse;
import com.etm.dto.response.SubmissionResponse;
import com.etm.model.User;
import com.etm.repository.UserRepository;
import com.etm.service.ExamService;
import com.etm.service.GradingService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class SubmissionController {

    @Autowired
    private ExamService examService;

    @Autowired
    private GradingService gradingService;

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/exams/{examId}/start")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<SubmissionResponse> startExam(@PathVariable Long examId, @AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        return new ResponseEntity<>(examService.startExam(examId, user.getId()), HttpStatus.CREATED);
    }

    @PostMapping("/submissions/{id}/answer")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<AnswerResponse> saveAnswer(@PathVariable Long id, @Valid @RequestBody SubmitAnswerRequest request) {
        return ResponseEntity.ok(examService.submitAnswer(id, request));
    }

    @PostMapping("/submissions/{id}/submit")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<SubmissionResponse> submitExam(@PathVariable Long id) {
        return ResponseEntity.ok(examService.submitExam(id));
    }

    @GetMapping("/submissions/{id}")
    public ResponseEntity<SubmissionResponse> getSubmissionDetails(@PathVariable Long id) {
        return ResponseEntity.ok(examService.getSubmission(id));
    }

    @GetMapping("/exams/{examId}/submissions")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<PageResponse<SubmissionResponse>> getSubmissionsByExam(
            @PathVariable Long examId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(examService.getSubmissionsByExam(examId, PageRequest.of(page, size)));
    }

    @GetMapping("/students/my/submissions")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<PageResponse<SubmissionResponse>> getMySubmissions(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        return ResponseEntity.ok(examService.getSubmissionsByStudent(user.getId(), PageRequest.of(page, size)));
    }

    @PutMapping("/submissions/{id}/grade")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<Void> gradeSubmission(@PathVariable Long id, @Valid @RequestBody GradeSubmissionRequest request) {
        gradingService.gradeSubmission(id, request);
        return ResponseEntity.ok().build();
    }
}
