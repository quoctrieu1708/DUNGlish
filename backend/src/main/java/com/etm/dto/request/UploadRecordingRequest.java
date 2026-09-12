package com.etm.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UploadRecordingRequest {
    @NotNull(message = "Schedule ID is required")
    private Long scheduleId;
    
    @NotBlank(message = "Title is required")
    private String title;
    
    private Integer durationSeconds;
}
