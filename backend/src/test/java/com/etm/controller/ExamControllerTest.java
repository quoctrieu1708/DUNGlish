package com.etm.controller;

import com.etm.dto.request.CreateExamRequest;
import com.etm.dto.response.ExamResponse;
import com.etm.dto.response.QuestionResponse;
import com.etm.service.ExamService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ExamController.class)
@AutoConfigureMockMvc(addFilters = false)
class ExamControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ExamService examService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @WithMockUser(roles = "TEACHER")
    void testCreateExam() throws Exception {
        CreateExamRequest req = new CreateExamRequest();
        req.setTitle("Midterm");
        req.setClassroomId(1L);

        ExamResponse res = ExamResponse.builder().id(1L).title("Midterm").build();
        when(examService.createExam(any())).thenReturn(res);

        mockMvc.perform(post("/api/exams")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Midterm"));
    }

    @Test
    @WithMockUser(roles = "STUDENT")
    void testGetQuestionsStudent() throws Exception {
        QuestionResponse q = QuestionResponse.builder().id(1L).content("Q1").build();
        when(examService.getQuestions(anyLong(), anyBoolean())).thenReturn(Collections.singletonList(q));

        mockMvc.perform(get("/api/exams/1/questions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].content").value("Q1"));
    }

    @Test
    @WithMockUser(roles = "TEACHER")
    void testPublishExam() throws Exception {
        mockMvc.perform(put("/api/exams/1/publish"))
                .andExpect(status().isOk());
    }
}
