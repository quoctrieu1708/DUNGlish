package com.etm.dto.request;

import lombok.Data;
import java.util.List;

@Data
public class GradeSubmissionRequest {
    private List<GradeAnswerRequest> answers;
    private String teacherFeedback;
}
