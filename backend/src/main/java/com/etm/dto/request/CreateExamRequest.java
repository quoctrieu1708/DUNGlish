package com.etm.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class CreateExamRequest {
    @NotBlank(message = "Title is required")
    private String title;
    private String description;
    private String skillType = "LISTENING";
    private String sectionsMetadataJson;
    @NotNull(message = "Classroom ID is required")
    private Long classroomId;
    private Long lessonId;
    private Integer durationMinutes;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private BigDecimal totalPoints;
    private Boolean shuffleQuestions = false;
    private List<CreateQuestionRequest> questions;
}
