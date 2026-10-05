package com.etm.controller;

import com.etm.dto.request.CreateClassRequest;
import com.etm.dto.request.EnrollStudentRequest;
import com.etm.dto.request.UpdateClassRequest;
import com.etm.dto.response.ClassroomResponse;
import com.etm.dto.response.EnrollmentResponse;
import com.etm.dto.response.PageResponse;
import com.etm.model.ClassStatus;
import com.etm.model.Role;
import com.etm.model.User;
import com.etm.repository.UserRepository;
import com.etm.service.ClassroomService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/classes")
public class ClassroomController {

    @Autowired
    private ClassroomService classroomService;

    @Autowired
    private UserRepository userRepository;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<ClassroomResponse> createClassroom(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody CreateClassRequest request) {
        User currentUser = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (currentUser.getRole() == Role.TEACHER) {
            request.setTeacherId(currentUser.getId());
        } else if (currentUser.getRole() == Role.ADMIN) {
            if (request.getTeacherId() == null) {
                throw new IllegalArgumentException("Teacher ID is required");
            }
        }
        return new ResponseEntity<>(classroomService.createClassroom(request), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<PageResponse<ClassroomResponse>> getClassrooms(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) ClassStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        
        Pageable pageable = PageRequest.of(page, size);
        
        boolean isAdmin = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        boolean isTeacher = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_TEACHER"));
        boolean isStudent = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_STUDENT"));

        if (isAdmin) {
            return ResponseEntity.ok(classroomService.getAllClassrooms(pageable, search, status));
        } else {
            User user = userRepository.findByUsername(userDetails.getUsername())
                    .orElseThrow(() -> new RuntimeException("User not found"));
            if (isTeacher) {
                return ResponseEntity.ok(classroomService.getClassroomsByTeacher(user.getId(), pageable));
            } else if (isStudent) {
                return ResponseEntity.ok(classroomService.getClassroomsByStudent(user.getId(), pageable));
            }
        }
        
        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    @GetMapping("/{id}")
    public ResponseEntity<ClassroomResponse> getClassroomById(@PathVariable Long id) {
        return ResponseEntity.ok(classroomService.getClassroomById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<ClassroomResponse> updateClassroom(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id, 
            @Valid @RequestBody UpdateClassRequest request) {
        User currentUser = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        return ResponseEntity.ok(classroomService.updateClassroom(id, request, currentUser));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<Void> deleteClassroom(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {
        User currentUser = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        classroomService.deleteClassroom(id, currentUser);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/enroll")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<Void> enrollStudents(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id, 
            @Valid @RequestBody EnrollStudentRequest request) {
        User currentUser = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        classroomService.enrollStudents(id, request.getStudentIds(), currentUser);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}/enroll/{studentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<Void> removeStudent(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id, 
            @PathVariable Long studentId) {
        User currentUser = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        classroomService.removeStudent(id, studentId, currentUser);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/students")
    public ResponseEntity<PageResponse<EnrollmentResponse>> getEnrolledStudents(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(classroomService.getEnrolledStudents(id, pageable));
    }
}
