package com.etm.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ClassStatsResponse {
    private Long classId;
    private String className;
    private long studentCount;
    private double averageScore;
    private double attendanceRate;
    private double passRate;
}
