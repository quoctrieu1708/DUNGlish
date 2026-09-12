package com.etm.controller;

import com.etm.dto.response.MaterialResponse;
import com.etm.exception.ResourceNotFoundException;
import com.etm.model.LessonMaterial;
import com.etm.repository.LessonMaterialRepository;
import com.etm.service.LessonService;
import com.etm.service.storage.StorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
public class LessonMaterialController {

    @Autowired
    private LessonService lessonService;
    
    @Autowired
    private LessonMaterialRepository materialRepository;
    
    @Autowired
    private StorageService storageService;

    @PostMapping("/lessons/{lessonId}/materials")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<MaterialResponse> uploadMaterial(
            @PathVariable Long lessonId, 
            @RequestParam("file") MultipartFile file) {
        return new ResponseEntity<>(lessonService.uploadMaterial(lessonId, file), HttpStatus.CREATED);
    }

    @DeleteMapping("/materials/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<Void> deleteMaterial(@PathVariable Long id) {
        lessonService.deleteMaterial(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/materials/{id}/download")
    public ResponseEntity<Resource> downloadMaterial(@PathVariable Long id) {
        LessonMaterial material = materialRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found"));
                
        Resource file = storageService.loadAsResource(material.getFilePath());
        
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + material.getOriginalName() + "\"")
                .body(file);
    }
}
