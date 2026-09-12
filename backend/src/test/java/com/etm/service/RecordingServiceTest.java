package com.etm.service;

import com.etm.model.LessonSchedule;
import com.etm.model.Lesson;
import com.etm.model.Classroom;
import com.etm.model.Recording;
import com.etm.repository.LessonScheduleRepository;
import com.etm.repository.RecordingRepository;
import com.etm.service.storage.StorageService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecordingServiceTest {

    @Mock
    private RecordingRepository recordingRepository;
    @Mock
    private LessonScheduleRepository scheduleRepository;
    @Mock
    private StorageService storageService;

    @InjectMocks
    private RecordingService recordingService;

    @Test
    void testUploadRecording() {
        MockMultipartFile file = new MockMultipartFile("file", "vid.mp4", "video/mp4", "video".getBytes());
        Classroom classroom = Classroom.builder().id(1L).build();
        Lesson lesson = Lesson.builder().classroom(classroom).build();
        LessonSchedule schedule = LessonSchedule.builder().id(1L).lesson(lesson).build();
        
        when(scheduleRepository.findById(1L)).thenReturn(Optional.of(schedule));
        when(storageService.store(any(), any())).thenReturn("path/vid.mp4");
        
        Recording rec = Recording.builder().id(1L).classroom(classroom).lessonSchedule(schedule).title("Vid").build();
        when(recordingRepository.save(any())).thenReturn(rec);
        
        var response = recordingService.uploadRecording(1L, file, "Vid", 3600);
        assertEquals("Vid", response.getTitle());
    }
}
