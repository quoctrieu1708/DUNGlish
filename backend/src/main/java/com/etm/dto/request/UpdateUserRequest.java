package com.etm.dto.request;

import jakarta.validation.constraints.Email;
import lombok.Data;

@Data
public class UpdateUserRequest {
    @Email(message = "Email should be valid")
    private String email;
    
    private String fullName;
    private String phone;
    private Boolean enabled;
}
