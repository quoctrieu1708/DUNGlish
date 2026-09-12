package com.etm.repository;

import com.etm.model.Question;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuestionRepository extends JpaRepository<Question, Long> {
    List<Question> findByExamId(Long examId);
    List<Question> findByExamIdOrderByOrderIndexAsc(Long examId);
    long countByExamId(Long examId);
    void deleteByExamId(Long examId);
}
