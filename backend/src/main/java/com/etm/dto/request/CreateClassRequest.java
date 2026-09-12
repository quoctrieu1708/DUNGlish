package com.etm.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;
import lombok.Data;

@Data
public class CreateClassRequest {
    @NotBlank(message = "Class name is required")
    private String name;

    private String description;

    @NotNull(message = "Teacher ID is required")
    private Long teacherId;

    @Min(value = 1, message = "Max students must be at least 1")
    private Integer maxStudents;
}
