package com.etm;

import com.etm.model.Role;
import com.etm.model.User;
import com.etm.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

@SpringBootApplication
public class EtmApplication {
    public static void main(String[] args) {
        SpringApplication.run(EtmApplication.class, args);
    }

    @Bean
    @Profile("!test")
    public CommandLineRunner initDatabase(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> {
            seedUser(userRepository, passwordEncoder, "admin", "admin123", "admin@etm.com", "System Admin", Role.ADMIN);
            seedUser(userRepository, passwordEncoder, "teacher1", "teacher123", "teacher1@etm.com", "John Teacher", Role.TEACHER);
            seedUser(userRepository, passwordEncoder, "student1", "student123", "student1@etm.com", "Alice Student", Role.STUDENT);
            seedUser(userRepository, passwordEncoder, "student2", "student123", "student2@etm.com", "Bob Student", Role.STUDENT);
        };
    }

    private void seedUser(UserRepository repo, PasswordEncoder encoder, String username, String rawPassword, String email, String fullName, Role role) {
        User user = repo.findByUsername(username).orElse(new User());
        user.setUsername(username);
        user.setPassword(encoder.encode(rawPassword));
        user.setEmail(email);
        user.setFullName(fullName);
        user.setRole(role);
        user.setEnabled(true);
        repo.save(user);
        System.out.println(">>> SEEDED USER: " + username + " with password: " + rawPassword);
    }
}
