package com.etm.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateLessonRequest {
    @NotBlank(message = "Title is required")
    private String title;
    private String description;
    private String content;
    private Integer orderIndex;
}
