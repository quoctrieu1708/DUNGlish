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
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RecordingResponse> uploadRecording(
            @RequestParam(value = "scheduleId", required = false) Long scheduleId,
            @RequestParam(value = "classroomId", required = false) Long classroomId,
            @RequestParam(value = "roomId", required = false) String roomId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "title", required = false) String title,
            @RequestParam(value = "durationSeconds", required = false) Integer durationSeconds) {
        return ResponseEntity.ok(recordingService.uploadRecording(scheduleId, classroomId, roomId, file, title, durationSeconds));
    }

    @GetMapping("/recordings")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PageResponse<RecordingResponse>> getAllRecordings(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(recordingService.getAllRecordings(PageRequest.of(page, size)));
    }

    @GetMapping("/recordings/stream/{id}")
    public ResponseEntity<?> streamRecording(
            @PathVariable Long id,
            @RequestHeader(value = "Range", required = false) String rangeHeader) throws IOException {
        return recordingService.getVideoStream(id, rangeHeader);
    }

    @GetMapping("/recordings/download/{id}")
    public ResponseEntity<org.springframework.core.io.Resource> downloadRecording(
            @PathVariable Long id) throws IOException {
        return recordingService.downloadRecording(id);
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
