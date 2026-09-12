package com.etm.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateOrderingItemRequest {
    @NotBlank(message = "Content is required")
    private String content;
    @NotNull(message = "Correct position is required")
    private Integer correctPosition;
}
