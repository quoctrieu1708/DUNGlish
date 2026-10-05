package com.etm.service;

import com.etm.dto.request.CreateClassRequest;
import com.etm.dto.request.UpdateClassRequest;
import com.etm.dto.response.ClassroomResponse;
import com.etm.dto.response.EnrollmentResponse;
import com.etm.dto.response.PageResponse;
import com.etm.dto.response.UserResponse;
import com.etm.exception.ResourceNotFoundException;
import com.etm.model.*;
import com.etm.repository.ClassEnrollmentRepository;
import com.etm.repository.ClassroomRepository;
import com.etm.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Random;
import java.util.stream.Collectors;

@Service
public class ClassroomService {

    @Autowired
    private ClassroomRepository classroomRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ClassEnrollmentRepository enrollmentRepository;

    @Transactional
    public ClassroomResponse createClassroom(CreateClassRequest request) {
        User teacher = userRepository.findById(request.getTeacherId())
                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with id: " + request.getTeacherId()));

        if (teacher.getRole() != Role.TEACHER) {
            throw new IllegalArgumentException("User is not a teacher");
        }

        Classroom classroom = Classroom.builder()
                .name(request.getName())
                .description(request.getDescription())
                .code(generateUniqueCode())
                .teacher(teacher)
                .maxStudents(request.getMaxStudents() != null ? request.getMaxStudents() : 30)
                .status(ClassStatus.ACTIVE)
                .build();

        Classroom saved = classroomRepository.save(classroom);
        return mapToClassroomResponse(saved);
    }

    @Transactional
    public ClassroomResponse updateClassroom(Long id, UpdateClassRequest request, User currentUser) {
        Classroom classroom = classroomRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Classroom not found with id: " + id));

        if (currentUser != null && currentUser.getRole() == Role.TEACHER) {
            if (!classroom.getTeacher().getId().equals(currentUser.getId())) {
                throw new AccessDeniedException("You are not authorized to update this classroom");
            }
            request.setTeacherId(currentUser.getId());
        }

        if (request.getName() != null) classroom.setName(request.getName());
        if (request.getDescription() != null) classroom.setDescription(request.getDescription());
        if (request.getMaxStudents() != null) classroom.setMaxStudents(request.getMaxStudents());
        if (request.getStatus() != null) classroom.setStatus(request.getStatus());

        if ((currentUser == null || currentUser.getRole() == Role.ADMIN) && request.getTeacherId() != null && !request.getTeacherId().equals(classroom.getTeacher().getId())) {
            User teacher = userRepository.findById(request.getTeacherId())
                    .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with id: " + request.getTeacherId()));
            if (teacher.getRole() != Role.TEACHER) {
                throw new IllegalArgumentException("User is not a teacher");
            }
            classroom.setTeacher(teacher);
        }

        Classroom updated = classroomRepository.save(classroom);
        return mapToClassroomResponse(updated);
    }

    @Transactional
    public ClassroomResponse updateClassroom(Long id, UpdateClassRequest request) {
        return updateClassroom(id, request, null);
    }

    @Transactional
    public void deleteClassroom(Long id, User currentUser) {
        Classroom classroom = classroomRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Classroom not found with id: " + id));

        if (currentUser != null && currentUser.getRole() == Role.TEACHER) {
            if (!classroom.getTeacher().getId().equals(currentUser.getId())) {
                throw new AccessDeniedException("You are not authorized to delete this classroom");
            }
        }

        classroom.setStatus(ClassStatus.ARCHIVED);
        classroomRepository.save(classroom);
    }

    @Transactional
    public void deleteClassroom(Long id) {
        deleteClassroom(id, null);
    }

    public ClassroomResponse getClassroomById(Long id) {
        Classroom classroom = classroomRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Classroom not found with id: " + id));
        return mapToClassroomResponse(classroom);
    }

    public PageResponse<ClassroomResponse> getAllClassrooms(Pageable pageable, String search, ClassStatus status) {
        Page<Classroom> page;
        if (search != null && !search.isEmpty()) {
            page = classroomRepository.findByNameContainingIgnoreCase(search, pageable);
        } else if (status != null) {
            page = classroomRepository.findByStatus(status, pageable);
        } else {
            page = classroomRepository.findAll(pageable);
        }
        return mapToPageResponse(page);
    }

    public PageResponse<ClassroomResponse> getClassroomsByTeacher(Long teacherId, Pageable pageable) {
        Page<Classroom> page = classroomRepository.findByTeacherId(teacherId, pageable);
        return mapToPageResponse(page);
    }

    public PageResponse<ClassroomResponse> getClassroomsByStudent(Long studentId, Pageable pageable) {
        Page<ClassEnrollment> enrollments = enrollmentRepository.findByStudentIdAndStatus(studentId, EnrollmentStatus.ACTIVE, pageable);
        List<ClassroomResponse> content = enrollments.getContent().stream()
                .map(e -> mapToClassroomResponse(e.getClassroom()))
                .collect(Collectors.toList());

        return new PageResponse<>(content, enrollments.getNumber(), enrollments.getSize(), enrollments.getTotalElements(), enrollments.getTotalPages());
    }

    @Transactional
    public void enrollStudents(Long classroomId, List<Long> studentIds, User currentUser) {
        Classroom classroom = classroomRepository.findById(classroomId)
                .orElseThrow(() -> new ResourceNotFoundException("Classroom not found with id: " + classroomId));

        if (currentUser != null && currentUser.getRole() == Role.TEACHER) {
            if (!classroom.getTeacher().getId().equals(currentUser.getId())) {
                throw new AccessDeniedException("You are not authorized to enroll students in this classroom");
            }
        }

        if (classroom.getStatus() != ClassStatus.ACTIVE) {
            throw new IllegalArgumentException("Cannot enroll students in an archived classroom");
        }

        long currentEnrollmentCount = enrollmentRepository.countByClassroomIdAndStatus(classroomId, EnrollmentStatus.ACTIVE);
        
        if (currentEnrollmentCount + studentIds.size() > classroom.getMaxStudents()) {
            throw new IllegalArgumentException("Classroom capacity exceeded");
        }

        for (Long studentId : studentIds) {
            User student = userRepository.findById(studentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

            if (student.getRole() != Role.STUDENT) {
                throw new IllegalArgumentException("User with id " + studentId + " is not a student");
            }

            Optional<ClassEnrollment> existingEnrollment = enrollmentRepository.findByClassroomIdAndStudentId(classroomId, studentId);
            
            if (existingEnrollment.isPresent()) {
                ClassEnrollment enrollment = existingEnrollment.get();
                if (enrollment.getStatus() == EnrollmentStatus.DROPPED) {
                    enrollment.setStatus(EnrollmentStatus.ACTIVE);
                    enrollment.setEnrolledAt(LocalDateTime.now());
                    enrollmentRepository.save(enrollment);
                } else {
                    throw new IllegalArgumentException("Student is already enrolled in this class");
                }
            } else {
                ClassEnrollment newEnrollment = ClassEnrollment.builder()
                        .classroom(classroom)
                        .student(student)
                        .enrolledAt(LocalDateTime.now())
                        .status(EnrollmentStatus.ACTIVE)
                        .build();
                enrollmentRepository.save(newEnrollment);
            }
        }
    }

    @Transactional
    public void enrollStudents(Long classroomId, List<Long> studentIds) {
        enrollStudents(classroomId, studentIds, null);
    }

    @Transactional
    public void removeStudent(Long classroomId, Long studentId, User currentUser) {
        Classroom classroom = classroomRepository.findById(classroomId)
                .orElseThrow(() -> new ResourceNotFoundException("Classroom not found with id: " + classroomId));

        if (currentUser != null && currentUser.getRole() == Role.TEACHER) {
            if (!classroom.getTeacher().getId().equals(currentUser.getId())) {
                throw new AccessDeniedException("You are not authorized to remove students from this classroom");
            }
        }

        ClassEnrollment enrollment = enrollmentRepository.findByClassroomIdAndStudentId(classroomId, studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found for classroom id " + classroomId + " and student id " + studentId));
        
        enrollment.setStatus(EnrollmentStatus.DROPPED);
        enrollmentRepository.save(enrollment);
    }

    @Transactional
    public void removeStudent(Long classroomId, Long studentId) {
        removeStudent(classroomId, studentId, null);
    }

    public PageResponse<EnrollmentResponse> getEnrolledStudents(Long classroomId, Pageable pageable) {
        if (!classroomRepository.existsById(classroomId)) {
            throw new ResourceNotFoundException("Classroom not found with id: " + classroomId);
        }

        Page<ClassEnrollment> enrollments = enrollmentRepository.findByClassroomIdAndStatus(classroomId, EnrollmentStatus.ACTIVE, pageable);
        
        List<EnrollmentResponse> content = enrollments.getContent().stream()
                .map(e -> EnrollmentResponse.builder()
                        .id(e.getId())
                        .student(mapToUserResponse(e.getStudent()))
                        .enrolledAt(e.getEnrolledAt())
                        .status(e.getStatus())
                        .build())
                .collect(Collectors.toList());

        return new PageResponse<>(content, enrollments.getNumber(), enrollments.getSize(), enrollments.getTotalElements(), enrollments.getTotalPages());
    }

    public String generateUniqueCode() {
        String characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        Random random = new Random();
        StringBuilder code = new StringBuilder();
        do {
            code.setLength(0);
            for (int i = 0; i < 6; i++) {
                code.append(characters.charAt(random.nextInt(characters.length())));
            }
        } while (classroomRepository.existsByCode(code.toString()));
        
        return code.toString();
    }

    private ClassroomResponse mapToClassroomResponse(Classroom classroom) {
        long count = enrollmentRepository.countByClassroomIdAndStatus(classroom.getId(), EnrollmentStatus.ACTIVE);
        
        return ClassroomResponse.builder()
                .id(classroom.getId())
                .name(classroom.getName())
                .description(classroom.getDescription())
                .code(classroom.getCode())
                .teacher(mapToUserResponse(classroom.getTeacher()))
                .status(classroom.getStatus())
                .maxStudents(classroom.getMaxStudents())
                .studentCount(count)
                .createdAt(classroom.getCreatedAt())
                .build();
    }

    private UserResponse mapToUserResponse(User user) {
        if (user == null) return null;
        return UserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phone(user.getPhone())
                .role(user.getRole())
                .avatarPath(user.getAvatarPath())
                .enabled(user.getEnabled())
                .createdAt(user.getCreatedAt())
                .build();
    }

    private PageResponse<ClassroomResponse> mapToPageResponse(Page<Classroom> page) {
        List<ClassroomResponse> content = page.getContent().stream()
                .map(this::mapToClassroomResponse)
                .collect(Collectors.toList());
        return new PageResponse<>(content, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }
}
