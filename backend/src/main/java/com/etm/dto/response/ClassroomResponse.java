package com.etm.dto.response;

import com.etm.model.ClassStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ClassroomResponse {
    private Long id;
    private String name;
    private String description;
    private String code;
    private UserResponse teacher;
    private ClassStatus status;
    private Integer maxStudents;
    private long studentCount;
    private LocalDateTime createdAt;
}
