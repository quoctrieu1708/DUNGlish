package com.etm.controller;

import com.etm.dto.request.CreateClassRequest;
import com.etm.dto.request.EnrollStudentRequest;
import com.etm.dto.response.ClassroomResponse;
import com.etm.dto.response.EnrollmentResponse;
import com.etm.dto.response.PageResponse;
import com.etm.model.Role;
import com.etm.model.User;
import com.etm.repository.UserRepository;
import com.etm.service.ClassroomService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Collections;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;

@WebMvcTest(ClassroomController.class)
@AutoConfigureMockMvc(addFilters = false)
class ClassroomControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ClassroomService classroomService;

    @MockBean
    private UserRepository userRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        User admin = User.builder().id(1L).username("admin").role(Role.ADMIN).build();
        when(userRepository.findByUsername(any())).thenReturn(Optional.of(admin));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void testCreateClassroomAdmin() throws Exception {
        CreateClassRequest req = new CreateClassRequest();
        req.setName("Math 101");
        req.setTeacherId(1L);

        ClassroomResponse res = ClassroomResponse.builder().id(1L).name("Math 101").build();
        when(classroomService.createClassroom(any(CreateClassRequest.class))).thenReturn(res);

        mockMvc.perform(post("/api/classes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Math 101"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void testListClassroomsAdmin() throws Exception {
        ClassroomResponse res = ClassroomResponse.builder().name("Math 101").build();
        PageResponse<ClassroomResponse> page = new PageResponse<>(Collections.singletonList(res), 0, 10, 1, 1);
        when(classroomService.getAllClassrooms(any(), any(), any())).thenReturn(page);

        mockMvc.perform(get("/api/classes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value("Math 101"));
    }

    @Test
    @WithMockUser(username = "teacher", roles = "TEACHER")
    void testListClassroomsTeacher() throws Exception {
        User teacher = User.builder().id(1L).username("teacher").build();
        when(userRepository.findByUsername("teacher")).thenReturn(Optional.of(teacher));

        ClassroomResponse res = ClassroomResponse.builder().name("Teacher Class").build();
        PageResponse<ClassroomResponse> page = new PageResponse<>(Collections.singletonList(res), 0, 10, 1, 1);
        when(classroomService.getClassroomsByTeacher(anyLong(), any())).thenReturn(page);

        mockMvc.perform(get("/api/classes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value("Teacher Class"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void testEnrollStudents() throws Exception {
        EnrollStudentRequest req = new EnrollStudentRequest();
        req.setStudentIds(Collections.singletonList(2L));

        mockMvc.perform(post("/api/classes/1/enroll")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void testRemoveStudent() throws Exception {
        mockMvc.perform(delete("/api/classes/1/enroll/2"))
                .andExpect(status().isNoContent());
    }

    @Test
    @WithMockUser(roles = "TEACHER")
    void testGetEnrolledStudents() throws Exception {
        EnrollmentResponse res = EnrollmentResponse.builder().id(1L).build();
        PageResponse<EnrollmentResponse> page = new PageResponse<>(Collections.singletonList(res), 0, 10, 1, 1);
        when(classroomService.getEnrolledStudents(anyLong(), any())).thenReturn(page);

        mockMvc.perform(get("/api/classes/1/students"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(1));
    }
}
