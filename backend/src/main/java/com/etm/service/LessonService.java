package com.etm.service;

import com.etm.dto.request.*;
import com.etm.dto.response.*;
import com.etm.exception.ResourceNotFoundException;
import com.etm.model.*;
import com.etm.repository.*;
import com.etm.service.storage.StorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class LessonService {

    @Autowired
    private LessonRepository lessonRepository;
    @Autowired
    private ClassroomRepository classroomRepository;
    @Autowired
    private LessonScheduleRepository scheduleRepository;
    @Autowired
    private LessonMaterialRepository materialRepository;
    @Autowired
    private StorageService storageService;
    @Autowired
    private ClassEnrollmentRepository enrollmentRepository;
    @Autowired
    private UserRepository userRepository;

    @Transactional
    public LessonResponse createLesson(Long classroomId, CreateLessonRequest request) {
        Classroom classroom = classroomRepository.findById(classroomId)
                .orElseThrow(() -> new ResourceNotFoundException("Classroom not found"));

        Integer orderIndex = request.getOrderIndex();
        if (orderIndex == null) {
            orderIndex = (int) lessonRepository.countByClassroomId(classroomId) + 1;
        }

        Lesson lesson = Lesson.builder()
                .classroom(classroom)
                .title(request.getTitle())
                .description(request.getDescription())
                .content(request.getContent())
                .orderIndex(orderIndex)
                .status(LessonStatus.DRAFT)
                .build();

        lesson = lessonRepository.save(lesson);
        return mapToLessonResponse(lesson);
    }

    @Transactional
    public LessonResponse updateLesson(Long id, UpdateLessonRequest request) {
        Lesson lesson = lessonRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found"));

        if (request.getTitle() != null) lesson.setTitle(request.getTitle());
        if (request.getDescription() != null) lesson.setDescription(request.getDescription());
        if (request.getContent() != null) lesson.setContent(request.getContent());
        if (request.getOrderIndex() != null) lesson.setOrderIndex(request.getOrderIndex());
        if (request.getStatus() != null) lesson.setStatus(request.getStatus());

        return mapToLessonResponse(lessonRepository.save(lesson));
    }

    @Transactional
    public void deleteLesson(Long id) {
        if (!lessonRepository.existsById(id)) {
            throw new ResourceNotFoundException("Lesson not found");
        }
        materialRepository.deleteByLessonId(id);
        lessonRepository.deleteById(id);
    }

    public LessonResponse getLessonById(Long id) {
        Lesson lesson = lessonRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found"));
        return mapToLessonResponse(lesson);
    }

    @Cacheable(value = "lessons", key = "#classroomId + '_' + #pageable.pageNumber + '_' + #pageable.pageSize")
    public PageResponse<LessonResponse> getLessonsByClassroom(Long classroomId, Pageable pageable) {
        Page<Lesson> page = lessonRepository.findByClassroomId(classroomId, pageable);
        List<LessonResponse> list = page.getContent().stream()
                .map(this::mapToLessonResponse)
                .collect(Collectors.toList());
        return new PageResponse<>(list, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    @Transactional
    @CacheEvict(value = {"upcomingSchedules", "lessons"}, allEntries = true)
    public ScheduleResponse createSchedule(CreateScheduleRequest request) {
        Lesson lesson = lessonRepository.findById(request.getLessonId())
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found"));

        // Basic conflict validation
        if (scheduleRepository.existsByLessonIdAndStartTimeBetween(request.getLessonId(), request.getStartTime(), request.getEndTime())) {
            throw new IllegalArgumentException("Time conflict detected for this lesson");
        }
        
        if (request.getStartTime().isAfter(request.getEndTime())) {
            throw new IllegalArgumentException("Start time must be before end time");
        }

        LessonSchedule schedule = LessonSchedule.builder()
                .lesson(lesson)
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .status(ScheduleStatus.SCHEDULED)
                .meetingRoomId(UUID.randomUUID().toString())
                .build();

        schedule = scheduleRepository.save(schedule);
        return mapToScheduleResponse(schedule);
    }

    @Transactional
    @CacheEvict(value = "upcomingSchedules", allEntries = true)
    public ScheduleResponse updateSchedule(Long id, UpdateScheduleRequest request) {
        LessonSchedule schedule = scheduleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Schedule not found"));

        if (request.getStartTime() != null) schedule.setStartTime(request.getStartTime());
        if (request.getEndTime() != null) schedule.setEndTime(request.getEndTime());
        if (request.getStatus() != null) schedule.setStatus(request.getStatus());

        return mapToScheduleResponse(scheduleRepository.save(schedule));
    }

    public List<ScheduleResponse> getSchedulesByClassroom(Long classroomId) {
        return scheduleRepository.findByLessonClassroomId(classroomId).stream()
                .map(this::mapToScheduleResponse)
                .collect(Collectors.toList());
    }

    @Cacheable(value = "upcomingSchedules", key = "#userId + '_' + #role")
    public List<ScheduleResponse> getUpcomingSchedules(Long userId, Role role) {
        List<ScheduleResponse> allUpcoming = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        if (role == Role.TEACHER) {
            Page<Classroom> classes = classroomRepository.findByTeacherId(userId, Pageable.unpaged());
            for (Classroom c : classes) {
                allUpcoming.addAll(scheduleRepository.findByLessonClassroomId(c.getId()).stream()
                        .filter(s -> isScheduleActive(s, now))
                        .map(this::mapToScheduleResponse)
                        .collect(Collectors.toList()));
            }
        } else if (role == Role.STUDENT) {
            Page<ClassEnrollment> enrollments = enrollmentRepository.findByStudentIdAndStatus(userId, EnrollmentStatus.ACTIVE, Pageable.unpaged());
            for (ClassEnrollment ce : enrollments) {
                allUpcoming.addAll(scheduleRepository.findByLessonClassroomId(ce.getClassroom().getId()).stream()
                        .filter(s -> isScheduleActive(s, now))
                        .map(this::mapToScheduleResponse)
                        .collect(Collectors.toList()));
            }
        } else if (role == Role.ADMIN) {
            allUpcoming.addAll(scheduleRepository.findAll().stream()
                    .filter(s -> isScheduleActive(s, now))
                    .map(this::mapToScheduleResponse)
                    .collect(Collectors.toList()));
        }
        return allUpcoming;
    }

    private boolean isScheduleActive(LessonSchedule s, LocalDateTime now) {
        if (s.getStatus() != ScheduleStatus.SCHEDULED) {
            return false;
        }
        if (s.getEndTime() != null && s.getEndTime().isBefore(now)) {
            s.setStatus(ScheduleStatus.COMPLETED);
            scheduleRepository.save(s);
            return false;
        }
        return true;
    }

    @Transactional
    public MaterialResponse uploadMaterial(Long lessonId, MultipartFile file) {
        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found"));

        String directory = "materials/" + lesson.getClassroom().getId() + "/" + lessonId;
        String filePath = storageService.store(file, directory);

        LessonMaterial material = LessonMaterial.builder()
                .lesson(lesson)
                .originalName(file.getOriginalFilename())
                .filePath(filePath)
                .contentType(file.getContentType())
                .fileSize(file.getSize())
                .build();

        material = materialRepository.save(material);
        return mapToMaterialResponse(material);
    }

    @Transactional
    public void deleteMaterial(Long id) {
        LessonMaterial material = materialRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found"));
        storageService.delete(material.getFilePath());
        materialRepository.delete(material);
    }

    private LessonResponse mapToLessonResponse(Lesson lesson) {
        List<MaterialResponse> materials = materialRepository.findByLessonId(lesson.getId()).stream()
                .map(this::mapToMaterialResponse)
                .collect(Collectors.toList());

        List<ScheduleResponse> schedules = scheduleRepository.findByLessonId(lesson.getId()).stream()
                .map(this::mapToScheduleResponse)
                .collect(Collectors.toList());

        return LessonResponse.builder()
                .id(lesson.getId())
                .classroomId(lesson.getClassroom().getId())
                .title(lesson.getTitle())
                .description(lesson.getDescription())
                .content(lesson.getContent())
                .orderIndex(lesson.getOrderIndex())
                .status(lesson.getStatus())
                .materials(materials)
                .schedules(schedules)
                .createdAt(lesson.getCreatedAt())
                .build();
    }

    private ScheduleResponse mapToScheduleResponse(LessonSchedule s) {
        return ScheduleResponse.builder()
                .id(s.getId())
                .lessonId(s.getLesson().getId())
                .lessonTitle(s.getLesson().getTitle())
                .classroomId(s.getLesson().getClassroom().getId())
                .classroomName(s.getLesson().getClassroom().getName())
                .startTime(s.getStartTime())
                .endTime(s.getEndTime())
                .status(s.getStatus())
                .meetingRoomId(s.getMeetingRoomId())
                .build();
    }

    private MaterialResponse mapToMaterialResponse(LessonMaterial m) {
        String downloadUrl;
        try {
            downloadUrl = ServletUriComponentsBuilder.fromCurrentContextPath()
                    .path("/api/materials/")
                    .path(m.getId().toString())
                    .path("/download")
                    .toUriString();
        } catch (Exception e) {
            downloadUrl = "/api/materials/" + m.getId() + "/download";
        }

        return MaterialResponse.builder()
                .id(m.getId())
                .lessonId(m.getLesson().getId())
                .originalName(m.getOriginalName())
                .contentType(m.getContentType())
                .fileSize(m.getFileSize())
                .uploadedAt(m.getUploadedAt())
                .downloadUrl(downloadUrl)
                .build();
    }

    public ScheduleResponse getScheduleByRoomId(String roomId) {
        LessonSchedule schedule = scheduleRepository.findByMeetingRoomId(roomId)
                .orElseGet(() -> {
                    try {
                        return scheduleRepository.findById(Long.parseLong(roomId)).orElse(null);
                    } catch (NumberFormatException e) {
                        return null;
                    }
                });
        if (schedule == null) {
            throw new ResourceNotFoundException("Schedule not found for room: " + roomId);
        }
        return mapToScheduleResponse(schedule);
    }
}
