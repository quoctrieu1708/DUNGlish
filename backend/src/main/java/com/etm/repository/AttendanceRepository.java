package com.etm.repository;

import com.etm.model.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByLessonScheduleId(Long scheduleId);
    Optional<Attendance> findByLessonScheduleIdAndStudentId(Long scheduleId, Long studentId);
    List<Attendance> findByRoomId(String roomId);
    Optional<Attendance> findByRoomIdAndStudentId(String roomId, Long studentId);
    List<Attendance> findByClassroomId(Long classroomId);
    long countByStudentId(Long studentId);
}
