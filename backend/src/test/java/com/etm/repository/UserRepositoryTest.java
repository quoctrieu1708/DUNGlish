package com.etm.repository;

import com.etm.model.Role;
import com.etm.model.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@DataJpaTest
@ActiveProfiles("test")
class UserRepositoryTest {

    @Autowired
    private UserRepository userRepository;

    @Test
    void testFindByUsername() {
        User user = User.builder()
                .username("test1")
                .email("test1@test.com")
                .password("pwd")
                .fullName("Test 1")
                .role(Role.TEACHER)
                .build();
        userRepository.save(user);

        Optional<User> found = userRepository.findByUsername("test1");
        assertTrue(found.isPresent());
        assertEquals("test1", found.get().getUsername());
    }

    @Test
    void testExistsByEmail() {
        User user = User.builder()
                .username("test2")
                .email("test2@test.com")
                .password("pwd")
                .fullName("Test 2")
                .role(Role.STUDENT)
                .build();
        userRepository.save(user);

        assertTrue(userRepository.existsByEmail("test2@test.com"));
        assertFalse(userRepository.existsByEmail("nonexistent@test.com"));
    }

    @Test
    void testFindByRole() {
        User user1 = User.builder()
                .username("admin1")
                .email("admin1@test.com")
                .password("pwd")
                .fullName("Admin")
                .role(Role.ADMIN)
                .build();
        userRepository.save(user1);

        Page<User> admins = userRepository.findByRole(Role.ADMIN, PageRequest.of(0, 10));
        assertEquals(1, admins.getTotalElements());
    }
    
    @Test
    void testCountByRole() {
        User user = User.builder()
                .username("t1")
                .email("t1@test.com")
                .password("pwd")
                .fullName("Teacher")
                .role(Role.TEACHER)
                .build();
        userRepository.save(user);
        
        long count = userRepository.countByRole(Role.TEACHER);
        assertEquals(1, count);
    }
}
