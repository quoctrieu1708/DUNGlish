package com.etm.service;

import com.etm.dto.response.PageResponse;
import com.etm.dto.response.RecordingResponse;
import com.etm.exception.ResourceNotFoundException;
import com.etm.model.Classroom;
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

    @Autowired(required = false)
    private com.etm.repository.ClassroomRepository classroomRepository;

    @Autowired(required = false)
    private com.etm.repository.MeetSessionRepository meetSessionRepository;

    @Transactional
    public RecordingResponse uploadRecording(Long scheduleId, Long classroomId, String roomId, MultipartFile file, String title, Integer durationSeconds) {
        LessonSchedule schedule = null;
        Classroom classroom = null;

        if (scheduleId != null) {
            schedule = scheduleRepository.findById(scheduleId).orElse(null);
        }

        if (schedule == null && roomId != null) {
            schedule = scheduleRepository.findByMeetingRoomId(roomId).orElse(null);
        }

        if (schedule != null) {
            classroom = schedule.getLesson() != null ? schedule.getLesson().getClassroom() : null;
        }

        if (classroom == null && classroomId != null && classroomRepository != null) {
            classroom = classroomRepository.findById(classroomId).orElse(null);
        }

        if (classroom == null && roomId != null && roomId.startsWith("class-") && classroomRepository != null) {
            try {
                Long cid = Long.parseLong(roomId.replace("class-", ""));
                classroom = classroomRepository.findById(cid).orElse(null);
            } catch (Exception ignored) {}
        }

        String directory = "recordings/" + (classroom != null ? classroom.getId() : "general") + "/" + (schedule != null ? schedule.getId() : (roomId != null ? roomId : "instant"));
        String filePath = storageService.store(file, directory);

        String recordingTitle = title;
        if (recordingTitle == null || recordingTitle.trim().isEmpty()) {
            recordingTitle = "Bản ghi cuộc họp " + (classroom != null ? classroom.getName() : (roomId != null ? roomId : "")) + " - " + java.time.LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"));
        }

        Recording recording = Recording.builder()
                .lessonSchedule(schedule)
                .classroom(classroom)
                .title(recordingTitle)
                .filePath(filePath)
                .fileName(file.getOriginalFilename())
                .fileSize(file.getSize())
                .durationSeconds(durationSeconds)
                .status(RecordingStatus.READY)
                .build();

        recording = recordingRepository.save(recording);

        if (roomId != null && meetSessionRepository != null) {
            final Long recId = recording.getId();
            try {
                meetSessionRepository.findTopByRoomIdOrderByStartedAtDesc(roomId).ifPresent(ms -> {
                    if (ms.getRecordingId() == null) {
                        ms.setRecordingId(recId);
                        meetSessionRepository.save(ms);
                    }
                });
            } catch (Exception ignored) {}
        }

        return mapToResponse(recording);
    }

    @Transactional
    public RecordingResponse uploadRecording(Long scheduleId, MultipartFile file, String title, Integer durationSeconds) {
        return uploadRecording(scheduleId, null, null, file, title, durationSeconds);
    }

    public PageResponse<RecordingResponse> getAllRecordings(Pageable pageable) {
        Page<Recording> page = recordingRepository.findAll(pageable);
        List<RecordingResponse> content = page.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        return new PageResponse<>(content, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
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

    public ResponseEntity<?> getVideoStream(Long id, String rangeHeader) throws IOException {
        Recording recording = recordingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bản ghi bài học không tồn tại với ID: " + id));

        Resource videoResource;
        try {
            videoResource = storageService.loadAsResource(recording.getFilePath());
            if (!videoResource.exists() || !videoResource.isReadable()) {
                throw new ResourceNotFoundException("Tệp video không tồn tại trên hệ thống lưu trữ");
            }
        } catch (ResourceNotFoundException rnfe) {
            throw rnfe;
        } catch (Exception e) {
            throw new ResourceNotFoundException("Không thể đọc tệp video: " + e.getMessage());
        }

        long contentLength = videoResource.contentLength();

        MediaType mediaType = MediaType.parseMediaType("video/mp4");
        String fileName = (recording.getFileName() != null ? recording.getFileName() : recording.getFilePath()).toLowerCase();
        if (fileName.endsWith(".webm")) {
            mediaType = MediaType.parseMediaType("video/webm");
        } else if (fileName.endsWith(".mkv")) {
            mediaType = MediaType.parseMediaType("video/x-matroska");
        }

        long chunkSize = 2 * 1024 * 1024; // 2MB chunk

        // 1. Partial Content request (RFC 7233) when Range header is provided
        if (rangeHeader != null && rangeHeader.startsWith("bytes=")) {
            try {
                List<HttpRange> ranges = HttpRange.parseRanges(rangeHeader);
                if (!ranges.isEmpty()) {
                    HttpRange range = ranges.get(0);
                    long start = range.getRangeStart(contentLength);
                    long end = range.getRangeEnd(contentLength);
                    long rangeLength = Math.min(chunkSize, end - start + 1);
                    ResourceRegion region = new ResourceRegion(videoResource, start, rangeLength);

                    return ResponseEntity.status(HttpStatus.PARTIAL_CONTENT)
                            .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                            .contentType(mediaType)
                            .body(region);
                }
            } catch (Exception e) {
                // In case of invalid range header, fall through to full resource
            }
        }

        // 2. Full content response (200 OK) for initial metadata probe or direct streaming
        return ResponseEntity.ok()
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .header(HttpHeaders.CONTENT_LENGTH, String.valueOf(contentLength))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + (recording.getFileName() != null ? recording.getFileName() : "video.webm") + "\"")
                .contentType(mediaType)
                .body(videoResource);
    }

    public ResponseEntity<Resource> downloadRecording(Long id) throws IOException {
        Recording recording = recordingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bản ghi bài học không tồn tại với ID: " + id));

        Resource videoResource;
        try {
            videoResource = storageService.loadAsResource(recording.getFilePath());
            if (!videoResource.exists() || !videoResource.isReadable()) {
                throw new ResourceNotFoundException("Tệp video không tồn tại trên hệ thống lưu trữ");
            }
        } catch (ResourceNotFoundException rnfe) {
            throw rnfe;
        } catch (Exception e) {
            throw new ResourceNotFoundException("Không thể đọc tệp video: " + e.getMessage());
        }

        String fileName = recording.getFileName() != null ? recording.getFileName() : "recording-" + id + ".webm";

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                .header(HttpHeaders.CONTENT_LENGTH, String.valueOf(videoResource.contentLength()))
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(videoResource);
    }

    private RecordingResponse mapToResponse(Recording r) {
        String streamUrl;
        try {
            streamUrl = ServletUriComponentsBuilder.fromCurrentContextPath()
                    .path("/api/recordings/stream/")
                    .path(r.getId().toString())
                    .toUriString();
            if (streamUrl.contains("dunglish-backend.onrender.com")) {
                streamUrl = streamUrl.replace("dunglish-backend.onrender.com", "dunglish.onrender.com");
            }
            if (streamUrl.startsWith("http://dunglish.onrender.com")) {
                streamUrl = streamUrl.replace("http://dunglish.onrender.com", "https://dunglish.onrender.com");
            }
        } catch (Exception e) {
            streamUrl = "/api/recordings/stream/" + r.getId();
        }

        return RecordingResponse.builder()
                .id(r.getId())
                .scheduleId(r.getLessonSchedule() != null ? r.getLessonSchedule().getId() : null)
                .classroomId(r.getClassroom() != null ? r.getClassroom().getId() : null)
                .classroomName(r.getClassroom() != null ? r.getClassroom().getName() : null)
                .lessonTitle(r.getLessonSchedule() != null && r.getLessonSchedule().getLesson() != null ? r.getLessonSchedule().getLesson().getTitle() : null)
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
