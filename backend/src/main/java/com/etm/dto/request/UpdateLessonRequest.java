package com.etm.dto.request;

import com.etm.model.LessonStatus;
import lombok.Data;

@Data
public class UpdateLessonRequest {
    private String title;
    private String description;
    private String content;
    private Integer orderIndex;
    private LessonStatus status;
}
