package com.etm.service;

import com.etm.dto.response.PageResponse;
import com.etm.dto.response.RecordingResponse;
import com.etm.exception.ResourceNotFoundException;
import com.etm.model.LessonSchedule;
import com.etm.model.Recording;
import com.etm.model.RecordingStatus;
import com.etm.repository.LessonScheduleRepository;
import com.etm.repository.RecordingRepository;
import com.etm.service.storage.StorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.ResourceRegion;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpRange;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.IOException;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class RecordingService {

    @Autowired
    private RecordingRepository recordingRepository;

    @Autowired
    private LessonScheduleRepository scheduleRepository;

    @Autowired
    private StorageService storageService;

    @Transactional
    public RecordingResponse uploadRecording(Long scheduleId, MultipartFile file, String title, Integer durationSeconds) {
        LessonSchedule schedule = scheduleRepository.findById(scheduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Schedule not found"));

        Long classroomId = schedule.getLesson().getClassroom().getId();
        String directory = "recordings/" + classroomId + "/" + scheduleId;
        String filePath = storageService.store(file, directory);

        Recording recording = Recording.builder()
                .lessonSchedule(schedule)
                .classroom(schedule.getLesson().getClassroom())
                .title(title)
                .filePath(filePath)
                .fileName(file.getOriginalFilename())
                .fileSize(file.getSize())
                .durationSeconds(durationSeconds)
                .status(RecordingStatus.READY)
                .build();

        recording = recordingRepository.save(recording);
        return mapToResponse(recording);
    }

    public PageResponse<RecordingResponse> getRecordingsByClass(Long classId, Pageable pageable) {
        Page<Recording> page = recordingRepository.findByClassroomId(classId, pageable);
        List<RecordingResponse> content = page.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        return new PageResponse<>(content, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    @Transactional
    public void deleteRecording(Long id) {
        Recording recording = recordingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recording not found"));
        
        storageService.delete(recording.getFilePath());
        recordingRepository.delete(recording);
    }

    public RecordingResponse getRecordingById(Long id) {
        Recording recording = recordingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recording not found"));
        return mapToResponse(recording);
    }

    public ResponseEntity<ResourceRegion> getVideoStream(Long id, String rangeHeader) throws IOException {
        Recording recording = recordingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recording not found"));

        Resource videoResource = storageService.loadAsResource(recording.getFilePath());
        long contentLength = videoResource.contentLength();
        
        ResourceRegion region;
        if (rangeHeader != null) {
            HttpRange range = HttpRange.parseRanges(rangeHeader).get(0);
            long start = range.getRangeStart(contentLength);
            long end = range.getRangeEnd(contentLength);
            long rangeLength = Long.min(1024 * 1024, end - start + 1); // 1MB chunks
            region = new ResourceRegion(videoResource, start, rangeLength);
            return ResponseEntity.status(HttpStatus.PARTIAL_CONTENT)
                    .contentType(MediaType.parseMediaType("video/mp4"))
                    .body(region);
        } else {
            long rangeLength = Long.min(1024 * 1024, contentLength);
            region = new ResourceRegion(videoResource, 0, rangeLength);
            return ResponseEntity.status(HttpStatus.PARTIAL_CONTENT)
                    .contentType(MediaType.parseMediaType("video/mp4"))
                    .body(region);
        }
    }

    private RecordingResponse mapToResponse(Recording r) {
        String streamUrl;
        try {
            streamUrl = ServletUriComponentsBuilder.fromCurrentContextPath()
                    .path("/api/recordings/stream/")
                    .path(r.getId().toString())
                    .toUriString();
        } catch (Exception e) {
            streamUrl = "/api/recordings/stream/" + r.getId();
        }

        return RecordingResponse.builder()
                .id(r.getId())
                .scheduleId(r.getLessonSchedule().getId())
                .classroomId(r.getClassroom().getId())
                .title(r.getTitle())
                .fileName(r.getFileName())
                .fileSize(r.getFileSize())
                .durationSeconds(r.getDurationSeconds())
                .status(r.getStatus())
                .createdAt(r.getCreatedAt())
                .streamUrl(streamUrl)
                .build();
    }
}
