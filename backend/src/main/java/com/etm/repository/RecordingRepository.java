package com.etm.repository;

import com.etm.model.Recording;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RecordingRepository extends JpaRepository<Recording, Long> {
    Page<Recording> findByClassroomId(Long classroomId, Pageable pageable);
    long countByClassroomId(Long classroomId);
    java.util.Optional<Recording> findTopByLessonScheduleIdOrderByIdDesc(Long scheduleId);
    java.util.Optional<Recording> findTopByClassroomIdOrderByIdDesc(Long classroomId);
}
