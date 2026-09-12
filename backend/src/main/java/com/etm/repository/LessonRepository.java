package com.etm.repository;

import com.etm.model.Lesson;
import com.etm.model.LessonStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LessonRepository extends JpaRepository<Lesson, Long> {
    Page<Lesson> findByClassroomId(Long classroomId, Pageable pageable);
    List<Lesson> findByClassroomIdAndStatus(Long classroomId, LessonStatus status);
    List<Lesson> findByClassroomIdOrderByOrderIndexAsc(Long classroomId);
    long countByClassroomId(Long classroomId);
}
