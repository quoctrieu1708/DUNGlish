package com.etm.service.storage;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class LocalStorageServiceTest {

    @TempDir
    Path tempDir;

    private LocalStorageService storageService;

    @BeforeEach
    void setUp() {
        storageService = new LocalStorageService(tempDir.toString());
    }

    @Test
    void testStoreFile() {
        MockMultipartFile file = new MockMultipartFile("file", "test.txt", "text/plain", "content".getBytes());
        String path = storageService.store(file, "uploads");
        assertNotNull(path);
        assertTrue(path.startsWith("uploads/"));
        assertTrue(storageService.exists(path));
    }

    @Test
    void testLoadAsResource() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "test.txt", "text/plain", "content".getBytes());
        String path = storageService.store(file, "uploads");

        Resource resource = storageService.loadAsResource(path);
        assertTrue(resource.exists());
    }

    @Test
    void testDeleteFile() {
        MockMultipartFile file = new MockMultipartFile("file", "test.txt", "text/plain", "content".getBytes());
        String path = storageService.store(file, "uploads");

        assertTrue(storageService.exists(path));
        storageService.delete(path);
        assertFalse(storageService.exists(path));
    }
}
