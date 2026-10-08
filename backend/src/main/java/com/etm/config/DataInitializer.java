package com.etm.config;

import com.etm.model.Role;
import com.etm.model.User;
import com.etm.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        try {
            initUser("admin", "admin123", "admin@etm.com", "System Admin", Role.ADMIN);
            initUser("teacher1", "teacher123", "teacher1@etm.com", "John Teacher", Role.TEACHER);
            initUser("student1", "student123", "student1@etm.com", "Alice Student", Role.STUDENT);
            initUser("student2", "student123", "student2@etm.com", "Bob Student", Role.STUDENT);
        } catch (Exception e) {
            log.warn("DataInitializer encountered a warning while seeding users: {}", e.getMessage());
        }
    }

    private void initUser(String username, String rawPassword, String email, String fullName, Role role) {
        var existing = userRepository.findByUsername(username);
        if (existing.isEmpty()) {
            User user = User.builder()
                    .username(username)
                    .password(passwordEncoder.encode(rawPassword))
                    .email(email)
                    .fullName(fullName)
                    .role(role)
                    .enabled(true)
                    .createdAt(LocalDateTime.now())
                    .updatedAt(LocalDateTime.now())
                    .build();
            userRepository.save(user);
            log.info("Initialized default user: {} ({})", username, role);
        } else {
            User user = existing.get();
            if (!Boolean.TRUE.equals(user.getEnabled()) || !passwordEncoder.matches(rawPassword, user.getPassword())) {
                user.setPassword(passwordEncoder.encode(rawPassword));
                user.setEnabled(true);
                userRepository.save(user);
                log.info("Synchronized password for default user: {}", username);
            }
        }
    }
}
