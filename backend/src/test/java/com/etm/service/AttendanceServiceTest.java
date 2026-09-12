package com.etm.service;

import com.etm.model.Attendance;
import com.etm.model.LessonSchedule;
import com.etm.model.User;
import com.etm.repository.AttendanceRepository;
import com.etm.repository.LessonScheduleRepository;
import com.etm.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AttendanceServiceTest {

    @Mock
    private AttendanceRepository attendanceRepository;
    @Mock
    private LessonScheduleRepository scheduleRepository;
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private AttendanceService attendanceService;

    @Test
    void testJoinRoom() {
        LessonSchedule schedule = LessonSchedule.builder().id(1L).startTime(LocalDateTime.now().minusMinutes(5)).build();
        User student = User.builder().id(1L).build();
        
        when(scheduleRepository.findById(1L)).thenReturn(Optional.of(schedule));
        when(userRepository.findById(1L)).thenReturn(Optional.of(student));
        when(attendanceRepository.findByLessonScheduleIdAndStudentId(1L, 1L)).thenReturn(Optional.empty());
        
        attendanceService.joinRoom(1L, 1L);
        verify(attendanceRepository).save(any(Attendance.class));
    }
}
