package com.etm.dto.request;

import com.etm.model.ExamStatus;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class UpdateExamRequest {
    private String title;
    private String description;
    private String skillType;
    private String sectionsMetadataJson;
    private Integer durationMinutes;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private ExamStatus status;
    private Boolean shuffleQuestions;
}
