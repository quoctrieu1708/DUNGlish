package com.etm.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TeacherStatsResponse {
    private long totalClasses;
    private long totalStudents;
    private long totalLessons;
    private long totalExams;
    private long pendingGradingCount;
    private double avgClassScore;
}
