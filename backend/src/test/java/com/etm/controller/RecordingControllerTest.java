package com.etm.controller;

import com.etm.dto.response.RecordingResponse;
import com.etm.service.RecordingService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(RecordingController.class)
@AutoConfigureMockMvc(addFilters = false)
class RecordingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private RecordingService recordingService;

    @Test
    @WithMockUser(roles = "ADMIN")
    void testDeleteRecording() throws Exception {
        mockMvc.perform(delete("/api/recordings/1"))
                .andExpect(status().isNoContent());
    }
}
