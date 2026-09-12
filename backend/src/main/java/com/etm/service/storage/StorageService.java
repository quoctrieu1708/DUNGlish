package com.etm.service.storage;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface StorageService {
    String store(MultipartFile file, String directory);
    Resource loadAsResource(String filePath);
    void delete(String filePath);
    boolean exists(String filePath);
    long getFileSize(String filePath);
}
