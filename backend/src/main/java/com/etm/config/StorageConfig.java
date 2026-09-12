package com.etm.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class StorageConfig {

    @Value("${app.storage.path}")
    private String storagePath;

    @PostConstruct
    public void init() {
        try {
            Path root = Paths.get(storagePath);
            if (!Files.exists(root)) {
                Files.createDirectories(root);
            }
            Files.createDirectories(root.resolve("recordings"));
            Files.createDirectories(root.resolve("materials"));
            Files.createDirectories(root.resolve("audio"));
            Files.createDirectories(root.resolve("exports"));
        } catch (IOException e) {
            throw new RuntimeException("Could not initialize storage directories", e);
        }
    }
}
