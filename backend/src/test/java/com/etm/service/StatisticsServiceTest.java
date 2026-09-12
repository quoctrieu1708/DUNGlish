package com.etm.service;

import com.etm.dto.response.AdminStatsResponse;
import com.etm.model.Role;
import com.etm.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.any;

@ExtendWith(MockitoExtension.class)
class StatisticsServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private ClassroomRepository classroomRepository;
    @Mock private ExamRepository examRepository;
    @Mock private RecordingRepository recordingRepository;

    @InjectMocks
    private StatisticsService statisticsService;

    @Test
    void testGetAdminStats() {
        when(userRepository.count()).thenReturn(10L);
        when(userRepository.countByRole(Role.TEACHER)).thenReturn(2L);
        when(classroomRepository.count()).thenReturn(5L);
        
        AdminStatsResponse res = statisticsService.getAdminStats();
        assertEquals(10L, res.getTotalUsers());
        assertEquals(2L, res.getTotalTeachers());
        assertEquals(5L, res.getTotalClasses());
    }
}
