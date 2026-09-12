package com.etm.dto.request;

import com.etm.model.ClassStatus;
import jakarta.validation.constraints.Min;
import lombok.Data;

@Data
public class UpdateClassRequest {
    private String name;
    private String description;
    private Long teacherId;

    @Min(value = 1, message = "Max students must be at least 1")
    private Integer maxStudents;

    private ClassStatus status;
}
