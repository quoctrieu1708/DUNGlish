package com.etm.security;

import com.etm.model.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

class JwtTokenProviderTest {

    private JwtTokenProvider jwtTokenProvider;

    @BeforeEach
    void setUp() {
        jwtTokenProvider = new JwtTokenProvider();
        ReflectionTestUtils.setField(jwtTokenProvider, "jwtSecret", "aVeryLongRandomSecretKeyThatIsAtLeast256BitsForJwtSignatureAlgorithmToWorkCorrectly1234567890");
        ReflectionTestUtils.setField(jwtTokenProvider, "jwtExpirationInMs", 3600000L); // 1 hour
    }

    @Test
    void testGenerateToken() {
        String token = jwtTokenProvider.generateToken("testuser", Role.TEACHER);
        assertNotNull(token);
        assertTrue(token.length() > 0);
    }

    @Test
    void testGetUsernameFromJWT() {
        String token = jwtTokenProvider.generateToken("testuser", Role.TEACHER);
        String username = jwtTokenProvider.getUsernameFromJWT(token);
        assertEquals("testuser", username);
    }

    @Test
    void testGetRoleFromJWT() {
        String token = jwtTokenProvider.generateToken("testuser", Role.TEACHER);
        String role = jwtTokenProvider.getRoleFromJWT(token);
        assertEquals("TEACHER", role);
    }

    @Test
    void testValidateTokenValid() {
        String token = jwtTokenProvider.generateToken("testuser", Role.TEACHER);
        assertTrue(jwtTokenProvider.validateToken(token));
    }

    @Test
    void testValidateTokenInvalid() {
        assertFalse(jwtTokenProvider.validateToken("invalidTokenStr"));
    }
    
    @Test
    void testValidateTokenExpired() {
        ReflectionTestUtils.setField(jwtTokenProvider, "jwtExpirationInMs", -1000L); // expired
        String token = jwtTokenProvider.generateToken("testuser", Role.TEACHER);
        assertFalse(jwtTokenProvider.validateToken(token));
    }
}
