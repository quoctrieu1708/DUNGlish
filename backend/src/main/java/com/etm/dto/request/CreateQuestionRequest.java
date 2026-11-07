package com.etm.dto.request;

import com.etm.model.QuestionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;
import java.util.List;

@Data
public class CreateQuestionRequest {
    @NotBlank(message = "Content is required")
    private String content;
    @NotNull(message = "Question type is required")
    private QuestionType type;
    private BigDecimal points;
    private Integer orderIndex;
    private Integer sectionOrder = 1;
    private String groupType;
    private String wordLimitRule = "NONE";
    private Double clueTimestampSec;
    private String clueQuote;
    private String metadataJson;
    private String correctAnswer;
    private String audioFilePath;
    private List<CreateOptionRequest> options;
    private List<CreateMatchingPairRequest> matchingPairs;
    private List<CreateOrderingItemRequest> orderingItems;
}
