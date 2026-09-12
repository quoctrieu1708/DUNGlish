package com.etm.controller;

import com.etm.dto.request.GradeSubmissionRequest;
import com.etm.dto.request.SubmitAnswerRequest;
import com.etm.dto.response.AnswerResponse;
import com.etm.dto.response.SubmissionResponse;
import com.etm.model.User;
import com.etm.repository.UserRepository;
import com.etm.service.ExamService;
import com.etm.service.GradingService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(SubmissionController.class)
@AutoConfigureMockMvc(addFilters = false)
class SubmissionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ExamService examService;

    @MockBean
    private GradingService gradingService;

    @MockBean
    private UserRepository userRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @WithMockUser(username = "student", roles = "STUDENT")
    void testStartExam() throws Exception {
        User u = User.builder().id(1L).username("student").build();
        when(userRepository.findByUsername("student")).thenReturn(Optional.of(u));

        SubmissionResponse res = SubmissionResponse.builder().id(1L).build();
        when(examService.startExam(1L, 1L)).thenReturn(res);

        mockMvc.perform(post("/api/exams/1/start"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    @WithMockUser(roles = "STUDENT")
    void testSubmitAnswer() throws Exception {
        SubmitAnswerRequest req = new SubmitAnswerRequest();
        req.setQuestionId(2L);
        req.setAnswerText("Ans");

        AnswerResponse res = AnswerResponse.builder().id(1L).answerText("Ans").build();
        when(examService.submitAnswer(anyLong(), any())).thenReturn(res);

        mockMvc.perform(post("/api/submissions/1/answer")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answerText").value("Ans"));
    }

    @Test
    @WithMockUser(roles = "STUDENT")
    void testSubmitExam() throws Exception {
        SubmissionResponse res = SubmissionResponse.builder().id(1L).build();
        when(examService.submitExam(1L)).thenReturn(res);

        mockMvc.perform(post("/api/submissions/1/submit"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "TEACHER")
    void testGradeSubmission() throws Exception {
        GradeSubmissionRequest req = new GradeSubmissionRequest();
        
        mockMvc.perform(put("/api/submissions/1/grade")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk());
    }
}
