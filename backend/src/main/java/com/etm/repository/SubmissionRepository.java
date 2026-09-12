package com.etm.repository;

import com.etm.model.Submission;
import com.etm.model.SubmissionStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SubmissionRepository extends JpaRepository<Submission, Long> {
    Page<Submission> findByExamId(Long examId, Pageable pageable);
    Optional<Submission> findByExamIdAndStudentId(Long examId, Long studentId);
    Page<Submission> findByStudentId(Long studentId, Pageable pageable);
    boolean existsByExamIdAndStudentIdAndStatusNot(Long examId, Long studentId, SubmissionStatus status);
    long countByExamIdAndStatus(Long examId, SubmissionStatus status);
}
