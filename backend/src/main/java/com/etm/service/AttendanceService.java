package com.etm.service;

import com.etm.dto.response.AttendanceResponse;
import com.etm.exception.ResourceNotFoundException;
import com.etm.model.Attendance;
import com.etm.model.AttendanceStatus;
import com.etm.model.LessonSchedule;
import com.etm.model.User;
import com.etm.repository.AttendanceRepository;
import com.etm.repository.LessonScheduleRepository;
import com.etm.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AttendanceService {

    @Autowired
    private AttendanceRepository attendanceRepository;

    @Autowired
    private LessonScheduleRepository scheduleRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public void joinRoom(Long scheduleId, Long studentId) {
        LessonSchedule schedule = scheduleRepository.findById(scheduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Schedule not found"));

        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        LocalDateTime now = LocalDateTime.now();
        AttendanceStatus status = AttendanceStatus.PRESENT;
        
        // Late if joined 10 mins after start time
        if (now.isAfter(schedule.getStartTime().plusMinutes(10))) {
            status = AttendanceStatus.LATE;
        }

        Attendance attendance = attendanceRepository.findByLessonScheduleIdAndStudentId(scheduleId, studentId)
                .orElse(Attendance.builder()
                        .lessonSchedule(schedule)
                        .student(student)
                        .build());

        if (attendance.getJoinedAt() == null) {
            attendance.setJoinedAt(now);
            attendance.setStatus(status);
        }
        
        // Clear leftAt if they rejoin
        attendance.setLeftAt(null);
        attendanceRepository.save(attendance);
    }

    @Transactional
    public void leaveRoom(Long scheduleId, Long studentId) {
        Attendance attendance = attendanceRepository.findByLessonScheduleIdAndStudentId(scheduleId, studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Attendance record not found"));

        LocalDateTime now = LocalDateTime.now();
        attendance.setLeftAt(now);
        
        if (attendance.getJoinedAt() != null) {
            long minutes = Duration.between(attendance.getJoinedAt(), now).toMinutes();
            attendance.setDurationMinutes(attendance.getDurationMinutes() + (int) minutes);
        }

        attendanceRepository.save(attendance);
    }

    @Transactional
    public void joinRoom(Long scheduleId, String roomId, Long studentId) {
        Long targetScheduleId = scheduleId;
        if (targetScheduleId == null && roomId != null) {
            targetScheduleId = scheduleRepository.findByMeetingRoomId(roomId)
                    .map(LessonSchedule::getId)
                    .orElseGet(() -> {
                        try { return Long.parseLong(roomId); } catch (Exception e) { return null; }
                    });
        }
        if (targetScheduleId != null) {
            joinRoom(targetScheduleId, studentId);
        }
    }

    @Transactional
    public void leaveRoom(Long scheduleId, String roomId, Long studentId) {
        Long targetScheduleId = scheduleId;
        if (targetScheduleId == null && roomId != null) {
            targetScheduleId = scheduleRepository.findByMeetingRoomId(roomId)
                    .map(LessonSchedule::getId)
                    .orElseGet(() -> {
                        try { return Long.parseLong(roomId); } catch (Exception e) { return null; }
                    });
        }
        if (targetScheduleId != null) {
            leaveRoom(targetScheduleId, studentId);
        }
    }

    public List<AttendanceResponse> getAttendanceBySchedule(Long scheduleId) {
        return attendanceRepository.findByLessonScheduleId(scheduleId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private AttendanceResponse mapToResponse(Attendance a) {
        return AttendanceResponse.builder()
                .id(a.getId())
                .scheduleId(a.getLessonSchedule().getId())
                .studentId(a.getStudent().getId())
                .studentName(a.getStudent().getFullName())
                .joinedAt(a.getJoinedAt())
                .leftAt(a.getLeftAt())
                .durationMinutes(a.getDurationMinutes())
                .status(a.getStatus())
                .build();
    }
}
