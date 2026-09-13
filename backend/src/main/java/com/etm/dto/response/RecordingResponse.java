package com.etm.dto.response;

import com.etm.model.RecordingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RecordingResponse {
    private Long id;
    private Long scheduleId;
    private Long classroomId;
    private String classroomName;
    private String lessonTitle;
    private String title;
    private String fileName;
    private Long fileSize;
    private Integer durationSeconds;
    private RecordingStatus status;
    private LocalDateTime createdAt;
    private String streamUrl;
}
