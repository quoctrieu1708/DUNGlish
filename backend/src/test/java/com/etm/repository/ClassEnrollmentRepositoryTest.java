package com.etm.repository;

import com.etm.model.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.*;

@DataJpaTest
@ActiveProfiles("test")
class ClassEnrollmentRepositoryTest {

    @Autowired
    private ClassEnrollmentRepository enrollmentRepository;

    @Autowired
    private ClassroomRepository classroomRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void testFindByClassroomIdAndStatus() {
        User teacher = userRepository.save(User.builder().username("t1").email("t1@test").password("p").role(Role.TEACHER).build());
        Classroom classroom = classroomRepository.save(Classroom.builder().name("C1").code("C1").teacher(teacher).build());
        User student = userRepository.save(User.builder().username("s1").email("s1@test").password("p").role(Role.STUDENT).build());
        
        enrollmentRepository.save(ClassEnrollment.builder().classroom(classroom).student(student).status(EnrollmentStatus.ACTIVE).build());

        Page<ClassEnrollment> page = enrollmentRepository.findByClassroomIdAndStatus(classroom.getId(), EnrollmentStatus.ACTIVE, PageRequest.of(0, 10));
        assertEquals(1, page.getTotalElements());
    }

    @Test
    void testFindByStudentIdAndStatus() {
        User teacher = userRepository.save(User.builder().username("t2").email("t2@test").password("p").role(Role.TEACHER).build());
        Classroom classroom = classroomRepository.save(Classroom.builder().name("C2").code("C2").teacher(teacher).build());
        User student = userRepository.save(User.builder().username("s2").email("s2@test").password("p").role(Role.STUDENT).build());
        
        enrollmentRepository.save(ClassEnrollment.builder().classroom(classroom).student(student).status(EnrollmentStatus.ACTIVE).build());

        Page<ClassEnrollment> page = enrollmentRepository.findByStudentIdAndStatus(student.getId(), EnrollmentStatus.ACTIVE, PageRequest.of(0, 10));
        assertEquals(1, page.getTotalElements());
    }

    @Test
    void testExistsByClassroomIdAndStudentIdAndStatus() {
        User teacher = userRepository.save(User.builder().username("t3").email("t3@test").password("p").role(Role.TEACHER).build());
        Classroom classroom = classroomRepository.save(Classroom.builder().name("C3").code("C3").teacher(teacher).build());
        User student = userRepository.save(User.builder().username("s3").email("s3@test").password("p").role(Role.STUDENT).build());
        
        enrollmentRepository.save(ClassEnrollment.builder().classroom(classroom).student(student).status(EnrollmentStatus.ACTIVE).build());

        assertTrue(enrollmentRepository.existsByClassroomIdAndStudentIdAndStatus(classroom.getId(), student.getId(), EnrollmentStatus.ACTIVE));
    }

    @Test
    void testCountByClassroomIdAndStatus() {
        User teacher = userRepository.save(User.builder().username("t4").email("t4@test").password("p").role(Role.TEACHER).build());
        Classroom classroom = classroomRepository.save(Classroom.builder().name("C4").code("C4").teacher(teacher).build());
        User student = userRepository.save(User.builder().username("s4").email("s4@test").password("p").role(Role.STUDENT).build());
        
        enrollmentRepository.save(ClassEnrollment.builder().classroom(classroom).student(student).status(EnrollmentStatus.ACTIVE).build());

        long count = enrollmentRepository.countByClassroomIdAndStatus(classroom.getId(), EnrollmentStatus.ACTIVE);
        assertEquals(1, count);
    }
}
