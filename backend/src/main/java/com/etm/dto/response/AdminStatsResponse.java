package com.etm.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminStatsResponse {
    private long totalUsers;
    private long totalTeachers;
    private long totalStudents;
    private long totalClasses;
    private long activeClasses;
    private long totalExams;
    private long totalRecordings;
}
