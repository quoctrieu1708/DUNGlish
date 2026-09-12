package com.etm.service;

import com.etm.dto.request.LoginRequest;
import com.etm.dto.response.AuthResponse;
import com.etm.dto.response.UserResponse;
import com.etm.exception.ResourceNotFoundException;
import com.etm.model.Role;
import com.etm.model.User;
import com.etm.repository.UserRepository;
import com.etm.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private UserRepository userRepository;

    @Mock
    private JwtTokenProvider tokenProvider;

    @InjectMocks
    private AuthService authService;

    @Test
    void testLoginSuccess() {
        LoginRequest req = new LoginRequest();
        req.setUsername("user");
        req.setPassword("pass");

        Authentication auth = mock(Authentication.class);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(auth);

        User user = User.builder().id(1L).username("user").role(Role.ADMIN).build();
        when(userRepository.findByUsername("user")).thenReturn(Optional.of(user));
        when(tokenProvider.generateToken("user", Role.ADMIN)).thenReturn("mockToken");

        AuthResponse res = authService.login(req);

        assertEquals("mockToken", res.getToken());
        assertEquals("Bearer", res.getTokenType());
        assertEquals("user", res.getUser().getUsername());
    }

    @Test
    void testLoginFailure() {
        LoginRequest req = new LoginRequest();
        req.setUsername("user");
        req.setPassword("wrong");

        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        assertThrows(BadCredentialsException.class, () -> authService.login(req));
    }

    @Test
    void testGetCurrentUser() {
        User user = User.builder().id(1L).username("user").role(Role.TEACHER).build();
        when(userRepository.findByUsername("user")).thenReturn(Optional.of(user));

        UserResponse res = authService.getCurrentUser("user");
        assertEquals("user", res.getUsername());
        assertEquals(Role.TEACHER, res.getRole());
    }

    @Test
    void testGetCurrentUserNotFound() {
        when(userRepository.findByUsername("unknown")).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> authService.getCurrentUser("unknown"));
    }
}
