package com.etm.service;

import com.etm.dto.response.AdminStatsResponse;
import com.etm.dto.response.ClassStatsResponse;
import com.etm.dto.response.StudentStatsResponse;
import com.etm.dto.response.TeacherStatsResponse;
import com.etm.model.*;
import com.etm.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class StatisticsService {

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private ClassroomRepository classroomRepository;
    @Autowired
    private ExamRepository examRepository;
    @Autowired
    private RecordingRepository recordingRepository;
    @Autowired
    private SubmissionRepository submissionRepository;
    @Autowired
    private LessonRepository lessonRepository;
    @Autowired
    private ClassEnrollmentRepository enrollmentRepository;
    @Autowired
    private AttendanceRepository attendanceRepository;

    public AdminStatsResponse getAdminStats() {
        return AdminStatsResponse.builder()
                .totalUsers(userRepository.count())
                .totalTeachers(userRepository.countByRole(Role.TEACHER))
                .totalStudents(userRepository.countByRole(Role.STUDENT))
                .totalClasses(classroomRepository.count())
                .activeClasses(classroomRepository.countByStatus(ClassStatus.ACTIVE))
                .totalExams(examRepository.count())
                .totalRecordings(recordingRepository.count())
                .build();
    }

    public TeacherStatsResponse getTeacherStats(Long teacherId) {
        long totalClasses = classroomRepository.countByTeacherId(teacherId);
        
        // Simplified metrics for demonstration. 
        // In reality, this would require custom queries or summing over relationships.
        
        return TeacherStatsResponse.builder()
                .totalClasses(totalClasses)
                .totalStudents(0) // Requires complex join
                .totalLessons(0) 
                .totalExams(0)
                .pendingGradingCount(0)
                .avgClassScore(0.0)
                .build();
    }

    public StudentStatsResponse getStudentStats(Long studentId) {
        long enrolledClasses = enrollmentRepository.countByStudentIdAndStatus(studentId, EnrollmentStatus.ACTIVE);
        long attendanceCount = attendanceRepository.countByStudentId(studentId);
        
        return StudentStatsResponse.builder()
                .enrolledClassesCount(enrolledClasses)
                .completedLessonsCount(attendanceCount)
                .examsTakenCount(0) // Simplified
                .averageScore(0.0)
                .attendanceRate(0.0)
                .build();
    }
    
    public ClassStatsResponse getClassStats(Long classId) {
        Classroom c = classroomRepository.findById(classId).orElseThrow(() -> new RuntimeException("Class not found"));
        long studentCount = enrollmentRepository.countByClassroomIdAndStatus(classId, EnrollmentStatus.ACTIVE);
        return ClassStatsResponse.builder()
                .classId(classId)
                .className(c.getName())
                .studentCount(studentCount)
                .averageScore(0.0) // Simplified
                .attendanceRate(0.0)
                .passRate(0.0)
                .build();
    }
}
