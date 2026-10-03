package com.etm.dto.response;

import com.etm.model.AttendanceStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceResponse {
    private Long id;
    private Long scheduleId;
    private String roomId;
    private Long classroomId;
    private String classroomName;
    private Long studentId;
    private String studentName;
    private LocalDateTime joinedAt;
    private LocalDateTime leftAt;
    private Integer durationMinutes;
    private AttendanceStatus status;
}
