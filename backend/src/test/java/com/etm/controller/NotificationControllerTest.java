package com.etm.controller;

import com.etm.model.User;
import com.etm.repository.UserRepository;
import com.etm.service.NotificationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(NotificationController.class)
@AutoConfigureMockMvc(addFilters = false)
class NotificationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private NotificationService notificationService;
    
    @MockBean
    private UserRepository userRepository;

    @Test
    @WithMockUser(username = "u")
    void testMarkAsRead() throws Exception {
        User u = User.builder().id(1L).username("u").build();
        when(userRepository.findByUsername("u")).thenReturn(Optional.of(u));
        
        mockMvc.perform(put("/api/notifications/1/read"))
                .andExpect(status().isOk());
    }
}
