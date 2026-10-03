package com.etm.service;

import com.etm.dto.request.SaveMeetSessionRequest;
import com.etm.dto.response.AttendanceResponse;
import com.etm.dto.response.ChatMessageResponse;
import com.etm.dto.response.MeetSessionResponse;
import com.etm.exception.ResourceNotFoundException;
import com.etm.model.*;
import com.etm.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class MeetSessionService {

    @Autowired
    private MeetSessionRepository meetSessionRepository;

    @Autowired
    private ClassroomRepository classroomRepository;

    @Autowired
    private LessonScheduleRepository scheduleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AttendanceRepository attendanceRepository;

    @Autowired
    private ChatMessageRepository chatMessageRepository;

    @Autowired
    private RecordingRepository recordingRepository;

    @Transactional
    public MeetSessionResponse saveSession(SaveMeetSessionRequest req, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        // 1. Resolve Classroom
        Classroom classroom = null;
        if (req.getClassroomId() != null) {
            classroom = classroomRepository.findById(req.getClassroomId()).orElse(null);
        } else if (req.getRoomId() != null && req.getRoomId().startsWith("class-")) {
            try {
                Long classId = Long.parseLong(req.getRoomId().substring("class-".length()));
                classroom = classroomRepository.findById(classId).orElse(null);
            } catch (Exception ignored) {}
        }

        // 2. Resolve LessonSchedule
        LessonSchedule schedule = null;
        if (req.getScheduleId() != null) {
            schedule = scheduleRepository.findById(req.getScheduleId()).orElse(null);
            if (classroom == null && schedule != null && schedule.getLesson() != null) {
                classroom = schedule.getLesson().getClassroom();
            }
        } else if (req.getRoomId() != null) {
            schedule = scheduleRepository.findByMeetingRoomId(req.getRoomId()).orElse(null);
            if (classroom == null && schedule != null && schedule.getLesson() != null) {
                classroom = schedule.getLesson().getClassroom();
            }
        }

        // 3. Find if session already created recently for this roomId
        MeetSession session = null;
        if (req.getRoomId() != null) {
            Optional<MeetSession> existing = meetSessionRepository.findTopByRoomIdOrderByStartedAtDesc(req.getRoomId());
            if (existing.isPresent()) {
                MeetSession prev = existing.get();
                // If created within last 4 hours, update this session
                if (prev.getStartedAt() != null && prev.getStartedAt().isAfter(LocalDateTime.now().minusHours(4))) {
                    session = prev;
                }
            }
        }

        if (session == null) {
            session = MeetSession.builder()
                    .roomId(req.getRoomId())
                    .teacher(user)
                    .startedAt(req.getStartedAt() != null ? req.getStartedAt() : LocalDateTime.now())
                    .build();
        }

        // 4. Update fields
        if (classroom != null) session.setClassroom(classroom);
        if (schedule != null) session.setLessonSchedule(schedule);
        
        String title = req.getTitle();
        if (title == null || title.isBlank()) {
            if (schedule != null && schedule.getLesson() != null) {
                title = schedule.getLesson().getTitle();
            } else if (classroom != null) {
                title = "Buổi học lớp " + classroom.getName();
            } else {
                title = "Cuộc họp Meet (" + req.getRoomId() + ")";
            }
        }
        session.setTitle(title);

        if (req.getEndedAt() != null) {
            session.setEndedAt(req.getEndedAt());
        } else {
            session.setEndedAt(LocalDateTime.now());
        }

        if (req.getDurationSeconds() != null && req.getDurationSeconds() > 0) {
            session.setDurationSeconds(req.getDurationSeconds());
        }

        if (req.getParticipantCount() != null && req.getParticipantCount() > 0) {
            session.setParticipantCount(req.getParticipantCount());
        }

        if (req.getNotes() != null) {
            session.setNotes(req.getNotes());
        }

        // When meeting session ends, mark scheduled meeting as COMPLETED so it disappears from upcoming list
        if (schedule != null) {
            schedule.setStatus(ScheduleStatus.COMPLETED);
            scheduleRepository.save(schedule);
        }

        // 5. Check if any recording exists for this session
        if (session.getRecordingId() == null) {
            Long recId = null;
            if (schedule != null) {
                Optional<Recording> r = recordingRepository.findTopByLessonScheduleIdOrderByIdDesc(schedule.getId());
                if (r.isPresent()) {
                    recId = r.get().getId();
                }
            }
            if (recId == null && classroom != null) {
                Optional<Recording> r = recordingRepository.findTopByClassroomIdOrderByIdDesc(classroom.getId());
                if (r.isPresent()) {
                    recId = r.get().getId();
                }
            }
            if (recId != null) {
                session.setRecordingId(recId);
            }
        }

        session = meetSessionRepository.save(session);
        return mapToResponse(session, false);
    }

    public List<MeetSessionResponse> getTeacherSessions(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        List<MeetSession> sessions;
        if (user.getRole() == Role.ADMIN) {
            sessions = meetSessionRepository.findAll();
        } else {
            sessions = meetSessionRepository.findByTeacherIdOrderByStartedAtDesc(user.getId());
        }

        return sessions.stream()
                .map(s -> mapToResponse(s, false))
                .collect(Collectors.toList());
    }

    public List<MeetSessionResponse> getClassSessions(Long classId, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        Classroom classroom = classroomRepository.findById(classId)
                .orElseThrow(() -> new ResourceNotFoundException("Classroom not found: " + classId));

        // Strict security rule: Only teacher assigned to this classroom or ADMIN can access
        boolean isTeacherOfClass = classroom.getTeacher() != null && classroom.getTeacher().getId().equals(user.getId());
        if (!isTeacherOfClass && user.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Chỉ giáo viên phụ trách lớp học mới có quyền xem lịch sử các buổi Meet của lớp này");
        }

        return meetSessionRepository.findByClassroomIdOrderByStartedAtDesc(classId).stream()
                .map(s -> mapToResponse(s, false))
                .collect(Collectors.toList());
    }

    public MeetSessionResponse getSessionDetail(Long sessionId, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        MeetSession session = meetSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("MeetSession not found: " + sessionId));

        // Security check
        boolean isHost = session.getTeacher() != null && session.getTeacher().getId().equals(user.getId());
        boolean isClassTeacher = session.getClassroom() != null && session.getClassroom().getTeacher() != null 
                && session.getClassroom().getTeacher().getId().equals(user.getId());

        if (!isHost && !isClassTeacher && user.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Chỉ giáo viên của buổi học mới có quyền xem chi tiết điểm danh và lịch sử đoạn chat");
        }

        return mapToResponse(session, true);
    }

    private MeetSessionResponse mapToResponse(MeetSession s, boolean includeDetails) {
        MeetSessionResponse.MeetSessionResponseBuilder builder = MeetSessionResponse.builder()
                .id(s.getId())
                .roomId(s.getRoomId())
                .classroomId(s.getClassroom() != null ? s.getClassroom().getId() : null)
                .classroomName(s.getClassroom() != null ? s.getClassroom().getName() : null)
                .scheduleId(s.getLessonSchedule() != null ? s.getLessonSchedule().getId() : null)
                .lessonTitle(s.getLessonSchedule() != null && s.getLessonSchedule().getLesson() != null ? s.getLessonSchedule().getLesson().getTitle() : null)
                .teacherId(s.getTeacher() != null ? s.getTeacher().getId() : null)
                .teacherName(s.getTeacher() != null ? s.getTeacher().getFullName() : null)
                .title(s.getTitle())
                .startedAt(s.getStartedAt())
                .endedAt(s.getEndedAt())
                .durationSeconds(s.getDurationSeconds())
                .participantCount(s.getParticipantCount())
                .notes(s.getNotes())
                .recordingId(s.getRecordingId())
                .createdAt(s.getCreatedAt());

        if (s.getRecordingId() != null) {
            builder.recordingStreamUrl("/api/recordings/stream/" + s.getRecordingId());
        }

        if (includeDetails) {
            // 1. Fetch attendances (by roomId and scheduleId)
            Map<Long, AttendanceResponse> attendanceMap = new LinkedHashMap<>();

            if (s.getLessonSchedule() != null) {
                List<Attendance> schedAtt = attendanceRepository.findByLessonScheduleId(s.getLessonSchedule().getId());
                for (Attendance a : schedAtt) {
                    if (a.getStudent() != null) {
                        attendanceMap.put(a.getStudent().getId(), mapAttendance(a));
                    }
                }
            }

            if (s.getRoomId() != null) {
                List<Attendance> roomAtt = attendanceRepository.findByRoomId(s.getRoomId());
                for (Attendance a : roomAtt) {
                    if (a.getStudent() != null && !attendanceMap.containsKey(a.getStudent().getId())) {
                        attendanceMap.put(a.getStudent().getId(), mapAttendance(a));
                    }
                }
            }

            builder.attendances(new ArrayList<>(attendanceMap.values()));

            // 2. Fetch chat messages
            List<ChatMessageResponse> chatResponses = new ArrayList<>();
            if (s.getRoomId() != null) {
                List<ChatMessage> chatList = chatMessageRepository.findByRoomIdOrderBySentAtAsc(s.getRoomId());
                chatResponses = chatList.stream().map(m -> ChatMessageResponse.builder()
                        .id(m.getId())
                        .roomId(m.getRoomId())
                        .senderId(m.getSender() != null ? m.getSender().getId() : null)
                        .senderName(m.getSender() != null ? m.getSender().getFullName() : "Người dùng")
                        .content(m.getContent())
                        .sentAt(m.getSentAt())
                        .build())
                        .collect(Collectors.toList());
            }
            builder.chatMessages(chatResponses);
        }

        return builder.build();
    }

    private AttendanceResponse mapAttendance(Attendance a) {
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
