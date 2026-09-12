package com.etm.repository;

import com.etm.model.LessonSchedule;
import com.etm.model.ScheduleStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface LessonScheduleRepository extends JpaRepository<LessonSchedule, Long> {
    List<LessonSchedule> findByLessonId(Long lessonId);
    List<LessonSchedule> findByLessonClassroomId(Long classroomId);
    List<LessonSchedule> findByStatusAndStartTimeBefore(ScheduleStatus status, LocalDateTime time);
    List<LessonSchedule> findByLessonClassroomIdAndStartTimeBetween(Long classroomId, LocalDateTime start, LocalDateTime end);
    List<LessonSchedule> findByStatus(ScheduleStatus status);
    boolean existsByLessonIdAndStartTimeBetween(Long lessonId, LocalDateTime start, LocalDateTime end);
    java.util.Optional<LessonSchedule> findByMeetingRoomId(String meetingRoomId);
}
