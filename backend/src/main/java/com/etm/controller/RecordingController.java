package com.etm.controller;

import com.etm.dto.response.PageResponse;
import com.etm.dto.response.RecordingResponse;
import com.etm.service.RecordingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.support.ResourceRegion;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@RestController
@RequestMapping("/api")
public class RecordingController {

    @Autowired
    private RecordingService recordingService;

    @PostMapping("/recordings/upload")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<RecordingResponse> uploadRecording(
            @RequestParam("scheduleId") Long scheduleId,
            @RequestParam("file") MultipartFile file,
            @RequestParam("title") String title,
            @RequestParam(value = "durationSeconds", required = false) Integer durationSeconds) {
        return ResponseEntity.ok(recordingService.uploadRecording(scheduleId, file, title, durationSeconds));
    }

    @GetMapping("/recordings/stream/{id}")
    public ResponseEntity<ResourceRegion> streamRecording(
            @PathVariable Long id,
            @RequestHeader(value = "Range", required = false) String rangeHeader) throws IOException {
        return recordingService.getVideoStream(id, rangeHeader);
    }

    @GetMapping("/classes/{classId}/recordings")
    public ResponseEntity<PageResponse<RecordingResponse>> getRecordingsByClass(
            @PathVariable Long classId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(recordingService.getRecordingsByClass(classId, PageRequest.of(page, size)));
    }

    @DeleteMapping("/recordings/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<Void> deleteRecording(@PathVariable Long id) {
        recordingService.deleteRecording(id);
        return ResponseEntity.noContent().build();
    }
}
