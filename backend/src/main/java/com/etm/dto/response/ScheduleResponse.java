package com.etm.dto.response;

import com.etm.model.ScheduleStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ScheduleResponse {
    private Long id;
    private Long lessonId;
    private String lessonTitle;
    private Long classroomId;
    private String classroomName;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private ScheduleStatus status;
    private String meetingRoomId;
}
