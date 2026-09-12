package com.etm.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class SubmitAnswerRequest {
    @NotNull(message = "Question ID is required")
    private Long questionId;
    private String answerText;
    private Long selectedOptionId;
    private String matchingAnswerJson;
    private String orderingAnswerJson;
}
