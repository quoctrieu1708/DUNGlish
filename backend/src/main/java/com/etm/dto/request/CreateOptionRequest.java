package com.etm.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateOptionRequest {
    @NotBlank(message = "Content is required")
    private String content;
    private Boolean isCorrect;
    private Integer orderIndex;
}
