package com.etm.dto.response;

import com.etm.model.QuestionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnswerResponse {
    private Long id;
    private Long questionId;
    private String questionContent;
    private QuestionType questionType;
    private Integer sectionOrder;
    private String groupType;
    private String wordLimitRule;
    private Double clueTimestampSec;
    private String clueQuote;
    private String answerText;
    private Long selectedOptionId;
    private String selectedOptionContent;
    private String matchingAnswerJson;
    private String orderingAnswerJson;
    private BigDecimal score;
    private BigDecimal maxScore;
    private String feedback;
    private Boolean isAutoGraded;
    private String correctAnswer;
}
