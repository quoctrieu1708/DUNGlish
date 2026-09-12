package com.etm.dto.request;

import jakarta.validation.constraints.NotEmpty;
import lombok.Data;
import java.util.List;

@Data
public class EnrollStudentRequest {
    @NotEmpty(message = "Student IDs cannot be empty")
    private List<Long> studentIds;
}
