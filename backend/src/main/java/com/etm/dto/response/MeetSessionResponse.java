package com.etm.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MeetSessionResponse {
    private Long id;
    private String roomId;
    private Long classroomId;
    private String classroomName;
    private Long scheduleId;
    private String lessonTitle;
    private Long teacherId;
    private String teacherName;
    private String title;
    private LocalDateTime startedAt;
    private LocalDateTime endedAt;
    private Integer durationSeconds;
    private Integer participantCount;
    private String notes;
    private Long recordingId;
    private String recordingStreamUrl;
    private LocalDateTime createdAt;

    // Detailed lists for the history detail view
    private List<AttendanceResponse> attendances;
    private List<ChatMessageResponse> chatMessages;
}
