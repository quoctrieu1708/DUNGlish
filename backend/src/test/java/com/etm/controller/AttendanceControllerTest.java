package com.etm.controller;

import com.etm.model.User;
import com.etm.repository.UserRepository;
import com.etm.service.AttendanceService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AttendanceController.class)
@AutoConfigureMockMvc(addFilters = false)
class AttendanceControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AttendanceService attendanceService;

    @MockBean
    private UserRepository userRepository;

    @Test
    @WithMockUser(username = "s")
    void testJoinRoom() throws Exception {
        User u = User.builder().id(1L).username("s").build();
        when(userRepository.findByUsername("s")).thenReturn(Optional.of(u));
        
        mockMvc.perform(post("/api/attendance/join").param("scheduleId", "1"))
                .andExpect(status().isOk());
    }
}
