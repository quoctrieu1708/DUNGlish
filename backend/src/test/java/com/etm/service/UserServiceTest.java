package com.etm.service;

import com.etm.dto.request.CreateUserRequest;
import com.etm.dto.request.UpdateUserRequest;
import com.etm.dto.response.PageResponse;
import com.etm.dto.response.UserResponse;
import com.etm.exception.DuplicateResourceException;
import com.etm.exception.ResourceNotFoundException;
import com.etm.model.Role;
import com.etm.model.User;
import com.etm.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserService userService;

    @Test
    void testCreateUserSuccess() {
        CreateUserRequest req = new CreateUserRequest();
        req.setUsername("newuser");
        req.setEmail("newuser@test.com");
        req.setPassword("pwd123");
        req.setFullName("New User");
        req.setRole(Role.STUDENT);

        when(userRepository.existsByUsername("newuser")).thenReturn(false);
        when(userRepository.existsByEmail("newuser@test.com")).thenReturn(false);
        when(passwordEncoder.encode("pwd123")).thenReturn("encodedPwd");

        User savedUser = User.builder()
                .id(1L)
                .username(req.getUsername())
                .email(req.getEmail())
                .role(req.getRole())
                .fullName(req.getFullName())
                .enabled(true)
                .build();
        
        when(userRepository.save(any(User.class))).thenReturn(savedUser);

        UserResponse res = userService.createUser(req);

        assertNotNull(res);
        assertEquals(1L, res.getId());
        assertEquals("newuser", res.getUsername());
    }

    @Test
    void testCreateUserDuplicateUsername() {
        CreateUserRequest req = new CreateUserRequest();
        req.setUsername("existuser");

        when(userRepository.existsByUsername("existuser")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> userService.createUser(req));
    }

    @Test
    void testGetUserByIdNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> userService.getUserById(99L));
    }

    @Test
    void testUpdateUser() {
        User existing = User.builder().id(1L).email("old@test.com").enabled(true).build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(userRepository.existsByEmail("new@test.com")).thenReturn(false);

        User updated = User.builder().id(1L).email("new@test.com").enabled(true).build();
        when(userRepository.save(any())).thenReturn(updated);

        UpdateUserRequest req = new UpdateUserRequest();
        req.setEmail("new@test.com");

        UserResponse res = userService.updateUser(1L, req);
        assertEquals("new@test.com", res.getEmail());
    }

    @Test
    void testDeleteUser() {
        User existing = User.builder().id(1L).enabled(true).build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(userRepository.save(any())).thenReturn(existing);

        userService.deleteUser(1L);

        assertFalse(existing.getEnabled());
        verify(userRepository).save(existing);
    }
    
    @Test
    void testGetUsers() {
        User u = User.builder().id(1L).username("u1").role(Role.STUDENT).build();
        Page<User> page = new PageImpl<>(Collections.singletonList(u));
        when(userRepository.findAll(any(PageRequest.class))).thenReturn(page);
        
        PageResponse<UserResponse> res = userService.getUsers(null, null, 0, 10);
        assertEquals(1, res.getContent().size());
        assertEquals(1, res.getTotalElements());
    }
}
