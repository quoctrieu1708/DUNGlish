package com.etm.repository;

import com.etm.model.Exam;
import com.etm.model.ExamStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ExamRepository extends JpaRepository<Exam, Long> {
    Page<Exam> findByClassroomId(Long classroomId, Pageable pageable);
    Page<Exam> findByClassroomIdAndStatus(Long classroomId, ExamStatus status, Pageable pageable);
    Page<Exam> findByStatus(ExamStatus status, Pageable pageable);
    long countByClassroomId(Long classroomId);
}
