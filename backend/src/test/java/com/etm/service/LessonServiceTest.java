package com.etm.service;

import com.etm.dto.request.CreateLessonRequest;
import com.etm.dto.request.CreateScheduleRequest;
import com.etm.dto.response.LessonResponse;
import com.etm.dto.response.MaterialResponse;
import com.etm.dto.response.ScheduleResponse;
import com.etm.exception.ResourceNotFoundException;
import com.etm.model.Classroom;
import com.etm.model.Lesson;
import com.etm.model.LessonMaterial;
import com.etm.model.LessonSchedule;
import com.etm.repository.*;
import com.etm.service.storage.StorageService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LessonServiceTest {

    @Mock
    private LessonRepository lessonRepository;
    @Mock
    private ClassroomRepository classroomRepository;
    @Mock
    private LessonScheduleRepository scheduleRepository;
    @Mock
    private LessonMaterialRepository materialRepository;
    @Mock
    private StorageService storageService;
    @Mock
    private ClassEnrollmentRepository enrollmentRepository;
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private LessonService lessonService;

    @Test
    void testCreateLessonSuccess() {
        CreateLessonRequest req = new CreateLessonRequest();
        req.setTitle("Lesson 1");

        Classroom classroom = Classroom.builder().id(1L).build();
        when(classroomRepository.findById(1L)).thenReturn(Optional.of(classroom));
        when(lessonRepository.countByClassroomId(1L)).thenReturn(0L);

        Lesson saved = Lesson.builder().id(1L).title("Lesson 1").classroom(classroom).build();
        when(lessonRepository.save(any(Lesson.class))).thenReturn(saved);

        LessonResponse res = lessonService.createLesson(1L, req);
        assertEquals("Lesson 1", res.getTitle());
    }

    @Test
    void testCreateLessonClassroomNotFound() {
        CreateLessonRequest req = new CreateLessonRequest();
        when(classroomRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> lessonService.createLesson(99L, req));
    }

    @Test
    void testCreateScheduleSuccess() {
        CreateScheduleRequest req = new CreateScheduleRequest();
        req.setLessonId(1L);
        req.setStartTime(LocalDateTime.now().plusDays(1));
        req.setEndTime(LocalDateTime.now().plusDays(1).plusHours(1));

        Classroom classroom = Classroom.builder().id(1L).name("C1").build();
        Lesson lesson = Lesson.builder().id(1L).title("L1").classroom(classroom).build();

        when(lessonRepository.findById(1L)).thenReturn(Optional.of(lesson));
        when(scheduleRepository.existsByLessonIdAndStartTimeBetween(any(), any(), any())).thenReturn(false);

        LessonSchedule saved = LessonSchedule.builder().id(1L).lesson(lesson).startTime(req.getStartTime()).endTime(req.getEndTime()).meetingRoomId("UID").build();
        when(scheduleRepository.save(any())).thenReturn(saved);

        ScheduleResponse res = lessonService.createSchedule(req);
        assertEquals(1L, res.getLessonId());
    }

    @Test
    void testUploadMaterial() {
        MockMultipartFile file = new MockMultipartFile("file", "test.txt", "text/plain", "content".getBytes());
        Classroom classroom = Classroom.builder().id(1L).build();
        Lesson lesson = Lesson.builder().id(1L).classroom(classroom).build();

        when(lessonRepository.findById(1L)).thenReturn(Optional.of(lesson));
        when(storageService.store(any(), anyString())).thenReturn("path/to/test.txt");

        LessonMaterial material = LessonMaterial.builder().id(1L).lesson(lesson).originalName("test.txt").build();
        when(materialRepository.save(any())).thenReturn(material);

        MaterialResponse res = lessonService.uploadMaterial(1L, file);
        assertEquals("test.txt", res.getOriginalName());
    }

    @Test
    void testDeleteMaterial() {
        LessonMaterial material = LessonMaterial.builder().id(1L).filePath("path").build();
        when(materialRepository.findById(1L)).thenReturn(Optional.of(material));

        lessonService.deleteMaterial(1L);

        verify(storageService).delete("path");
        verify(materialRepository).delete(material);
    }
}
