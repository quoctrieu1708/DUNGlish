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

    @Autowired(required = false)
    private com.etm.repository.ClassroomRepository classroomRepository;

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
            if (roomId != null) {
                attendanceRepository.findByLessonScheduleIdAndStudentId(targetScheduleId, studentId)
                        .ifPresent(att -> {
                            att.setRoomId(roomId);
                            attendanceRepository.save(att);
                        });
            }
        } else if (roomId != null) {
            User student = userRepository.findById(studentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
            LocalDateTime now = LocalDateTime.now();
            Attendance attendance = attendanceRepository.findByRoomIdAndStudentId(roomId, studentId)
                    .orElse(Attendance.builder()
                            .roomId(roomId)
                            .student(student)
                            .status(AttendanceStatus.PRESENT)
                            .build());
            if (attendance.getJoinedAt() == null) {
                attendance.setJoinedAt(now);
                attendance.setStatus(AttendanceStatus.PRESENT);
            }
            if (classroomRepository != null && roomId.startsWith("class-")) {
                try {
                    Long classId = Long.parseLong(roomId.substring("class-".length()));
                    classroomRepository.findById(classId).ifPresent(attendance::setClassroom);
                } catch (Exception ignored) {}
            }
            attendance.setLeftAt(null);
            attendanceRepository.save(attendance);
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
        } else if (roomId != null) {
            attendanceRepository.findByRoomIdAndStudentId(roomId, studentId).ifPresent(att -> {
                LocalDateTime now = LocalDateTime.now();
                att.setLeftAt(now);
                if (att.getJoinedAt() != null) {
                    long minutes = Duration.between(att.getJoinedAt(), now).toMinutes();
                    att.setDurationMinutes(att.getDurationMinutes() + (int) minutes);
                }
                attendanceRepository.save(att);
            });
        }
    }

    public List<AttendanceResponse> getAttendanceBySchedule(Long scheduleId) {
        return attendanceRepository.findByLessonScheduleId(scheduleId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<AttendanceResponse> getAttendanceByRoom(String roomId) {
        return attendanceRepository.findByRoomId(roomId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public AttendanceResponse mapToResponse(Attendance a) {
        return AttendanceResponse.builder()
                .id(a.getId())
                .scheduleId(a.getLessonSchedule() != null ? a.getLessonSchedule().getId() : null)
                .roomId(a.getRoomId())
                .classroomId(a.getClassroom() != null ? a.getClassroom().getId() : null)
                .classroomName(a.getClassroom() != null ? a.getClassroom().getName() : null)
                .studentId(a.getStudent() != null ? a.getStudent().getId() : null)
                .studentName(a.getStudent() != null ? a.getStudent().getFullName() : null)
                .joinedAt(a.getJoinedAt())
                .leftAt(a.getLeftAt())
                .durationMinutes(a.getDurationMinutes())
                .status(a.getStatus())
                .build();
    }
}
