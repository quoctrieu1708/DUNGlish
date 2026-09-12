package com.etm.dto.response;

import com.etm.model.QuestionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QuestionResponse {
    private Long id;
    private String content;
    private QuestionType type;
    private BigDecimal points;
    private Integer orderIndex;
    private String correctAnswer; // Only for teacher
    private String audioFilePath;
    private List<OptionResponse> options;
    private List<MatchingPairResponse> matchingPairs;
    private List<OrderingItemResponse> orderingItems;
}
