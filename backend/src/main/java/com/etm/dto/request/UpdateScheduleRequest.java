package com.etm.dto.request;

import com.etm.model.ScheduleStatus;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class UpdateScheduleRequest {
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private ScheduleStatus status;
}
