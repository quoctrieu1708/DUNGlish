package com.etm.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentStatsResponse {
    private long enrolledClassesCount;
    private long completedLessonsCount;
    private long examsTakenCount;
    private double averageScore;
    private double attendanceRate;
}
