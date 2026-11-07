package com.etm.dto.response;

import com.etm.model.ExamStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExamResponse {
    private Long id;
    private Long classroomId;
    private String classroomName;
    private Long lessonId;
    private String title;
    private String description;
    private String skillType;
    private String sectionsMetadataJson;
    private Integer durationMinutes;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private ExamStatus status;
    private BigDecimal totalPoints;
    private Boolean shuffleQuestions;
    private long questionCount;
    private long submissionCount;
    private LocalDateTime createdAt;
}
