package com.etm.dto.response;

import com.etm.model.LessonStatus;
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
public class LessonResponse {
    private Long id;
    private Long classroomId;
    private String title;
    private String description;
    private String content;
    private Integer orderIndex;
    private LessonStatus status;
    private List<MaterialResponse> materials;
    private List<ScheduleResponse> schedules;
    private LocalDateTime createdAt;
}
