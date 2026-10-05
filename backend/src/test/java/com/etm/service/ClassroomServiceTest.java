package com.etm.service;

import com.etm.dto.request.CreateClassRequest;
import com.etm.dto.request.UpdateClassRequest;
import com.etm.dto.response.ClassroomResponse;
import com.etm.dto.response.PageResponse;
import com.etm.exception.ResourceNotFoundException;
import com.etm.model.ClassStatus;
import com.etm.model.Classroom;
import com.etm.model.Role;
import com.etm.model.User;
import com.etm.model.ClassEnrollment;
import com.etm.model.EnrollmentStatus;
import com.etm.repository.ClassEnrollmentRepository;
import com.etm.repository.ClassroomRepository;
import com.etm.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ClassroomServiceTest {

    @Mock
    private ClassroomRepository classroomRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ClassEnrollmentRepository enrollmentRepository;

    @InjectMocks
    private ClassroomService classroomService;

    @Test
    void testCreateClassroomSuccess() {
        CreateClassRequest req = new CreateClassRequest();
        req.setName("Math 101");
        req.setTeacherId(1L);
        req.setMaxStudents(30);

        User teacher = User.builder().id(1L).role(Role.TEACHER).build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(teacher));
        when(classroomRepository.existsByCode(anyString())).thenReturn(false);

        Classroom saved = Classroom.builder().id(1L).name("Math 101").teacher(teacher).status(ClassStatus.ACTIVE).code("ABCDEF").build();
        when(classroomRepository.save(any())).thenReturn(saved);
        when(enrollmentRepository.countByClassroomIdAndStatus(1L, EnrollmentStatus.ACTIVE)).thenReturn(0L);

        ClassroomResponse res = classroomService.createClassroom(req);

        assertEquals("Math 101", res.getName());
        assertEquals("ABCDEF", res.getCode());
    }

    @Test
    void testCreateClassroomTeacherNotFound() {
        CreateClassRequest req = new CreateClassRequest();
        req.setTeacherId(99L);

        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> classroomService.createClassroom(req));
    }

    @Test
    void testCreateClassroomNotATeacher() {
        CreateClassRequest req = new CreateClassRequest();
        req.setTeacherId(1L);

        User student = User.builder().id(1L).role(Role.STUDENT).build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(student));

        assertThrows(IllegalArgumentException.class, () -> classroomService.createClassroom(req));
    }

    @Test
    void testUpdateClassroom() {
        UpdateClassRequest req = new UpdateClassRequest();
        req.setName("Updated");

        User teacher = User.builder().id(1L).role(Role.TEACHER).build();
        Classroom existing = Classroom.builder().id(1L).name("Old").teacher(teacher).build();
        
        when(classroomRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(classroomRepository.save(any())).thenReturn(existing);

        ClassroomResponse res = classroomService.updateClassroom(1L, req);
        assertEquals("Updated", existing.getName());
    }

    @Test
    void testDeleteClassroom() {
        Classroom existing = Classroom.builder().id(1L).status(ClassStatus.ACTIVE).build();
        when(classroomRepository.findById(1L)).thenReturn(Optional.of(existing));

        classroomService.deleteClassroom(1L);

        assertEquals(ClassStatus.ARCHIVED, existing.getStatus());
        verify(classroomRepository).save(existing);
    }

    @Test
    void testGetClassroomById() {
        User teacher = User.builder().id(1L).build();
        Classroom existing = Classroom.builder().id(1L).name("Math").teacher(teacher).build();
        when(classroomRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(enrollmentRepository.countByClassroomIdAndStatus(1L, EnrollmentStatus.ACTIVE)).thenReturn(5L);

        ClassroomResponse res = classroomService.getClassroomById(1L);
        assertEquals("Math", res.getName());
        assertEquals(5L, res.getStudentCount());
    }

    @Test
    void testGetClassroomByIdNotFound() {
        when(classroomRepository.findById(99L)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> classroomService.getClassroomById(99L));
    }

    @Test
    void testGetClassroomsByTeacher() {
        User teacher = User.builder().id(1L).build();
        Classroom c = Classroom.builder().id(1L).teacher(teacher).build();
        Page<Classroom> page = new PageImpl<>(Collections.singletonList(c));
        when(classroomRepository.findByTeacherId(eq(1L), any())).thenReturn(page);

        PageResponse<ClassroomResponse> res = classroomService.getClassroomsByTeacher(1L, PageRequest.of(0, 10));
        assertEquals(1, res.getContent().size());
    }

    @Test
    void testEnrollStudentsSuccess() {
        Classroom c = Classroom.builder().id(1L).status(ClassStatus.ACTIVE).maxStudents(30).build();
        User student = User.builder().id(2L).role(Role.STUDENT).build();

        when(classroomRepository.findById(1L)).thenReturn(Optional.of(c));
        when(enrollmentRepository.countByClassroomIdAndStatus(1L, EnrollmentStatus.ACTIVE)).thenReturn(0L);
        when(userRepository.findById(2L)).thenReturn(Optional.of(student));
        when(enrollmentRepository.findByClassroomIdAndStudentId(1L, 2L)).thenReturn(Optional.empty());

        classroomService.enrollStudents(1L, Collections.singletonList(2L));

        verify(enrollmentRepository).save(any(ClassEnrollment.class));
    }

    @Test
    void testEnrollStudentsMaxCapacity() {
        Classroom c = Classroom.builder().id(1L).status(ClassStatus.ACTIVE).maxStudents(2).build();
        when(classroomRepository.findById(1L)).thenReturn(Optional.of(c));
        when(enrollmentRepository.countByClassroomIdAndStatus(1L, EnrollmentStatus.ACTIVE)).thenReturn(2L);

        assertThrows(IllegalArgumentException.class, () -> classroomService.enrollStudents(1L, Collections.singletonList(2L)));
    }

    @Test
    void testEnrollStudentsAlreadyEnrolled() {
        Classroom c = Classroom.builder().id(1L).status(ClassStatus.ACTIVE).maxStudents(30).build();
        User student = User.builder().id(2L).role(Role.STUDENT).build();
        ClassEnrollment enrollment = ClassEnrollment.builder().status(EnrollmentStatus.ACTIVE).build();

        when(classroomRepository.findById(1L)).thenReturn(Optional.of(c));
        when(enrollmentRepository.countByClassroomIdAndStatus(1L, EnrollmentStatus.ACTIVE)).thenReturn(0L);
        when(userRepository.findById(2L)).thenReturn(Optional.of(student));
        when(enrollmentRepository.findByClassroomIdAndStudentId(1L, 2L)).thenReturn(Optional.of(enrollment));

        assertThrows(IllegalArgumentException.class, () -> classroomService.enrollStudents(1L, Collections.singletonList(2L)));
    }

    @Test
    void testRemoveStudent() {
        Classroom classroom = Classroom.builder().id(1L).build();
        when(classroomRepository.findById(1L)).thenReturn(Optional.of(classroom));
        ClassEnrollment enrollment = ClassEnrollment.builder().id(1L).status(EnrollmentStatus.ACTIVE).build();
        when(enrollmentRepository.findByClassroomIdAndStudentId(1L, 2L)).thenReturn(Optional.of(enrollment));

        classroomService.removeStudent(1L, 2L);

        assertEquals(EnrollmentStatus.DROPPED, enrollment.getStatus());
        verify(enrollmentRepository).save(enrollment);
    }

    @Test
    void testGenerateUniqueCode() {
        when(classroomRepository.existsByCode(anyString())).thenReturn(true).thenReturn(false);
        String code = classroomService.generateUniqueCode();
        assertNotNull(code);
        assertEquals(6, code.length());
        verify(classroomRepository, times(2)).existsByCode(anyString());
    }
}
