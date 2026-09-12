package com.etm.repository;

import com.etm.model.ClassEnrollment;
import com.etm.model.EnrollmentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ClassEnrollmentRepository extends JpaRepository<ClassEnrollment, Long> {
    Page<ClassEnrollment> findByClassroomIdAndStatus(Long classroomId, EnrollmentStatus status, Pageable pageable);
    Page<ClassEnrollment> findByStudentIdAndStatus(Long studentId, EnrollmentStatus status, Pageable pageable);
    Optional<ClassEnrollment> findByClassroomIdAndStudentId(Long classroomId, Long studentId);
    boolean existsByClassroomIdAndStudentIdAndStatus(Long classroomId, Long studentId, EnrollmentStatus status);
    long countByClassroomIdAndStatus(Long classroomId, EnrollmentStatus status);
    long countByStudentIdAndStatus(Long studentId, EnrollmentStatus status);
    void deleteByClassroomIdAndStudentId(Long classroomId, Long studentId);
}
