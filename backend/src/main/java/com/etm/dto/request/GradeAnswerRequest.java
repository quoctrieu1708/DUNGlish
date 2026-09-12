package com.etm.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class GradeAnswerRequest {
    @NotNull(message = "Answer ID is required")
    private Long answerId;
    private BigDecimal score;
    private String feedback;
}
