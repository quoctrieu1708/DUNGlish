package com.etm.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateMatchingPairRequest {
    @NotBlank(message = "Left item is required")
    private String leftItem;
    @NotBlank(message = "Right item is required")
    private String rightItem;
}
