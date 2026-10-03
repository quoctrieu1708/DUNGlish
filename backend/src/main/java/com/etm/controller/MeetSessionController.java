package com.etm.controller;

import com.etm.dto.request.SaveMeetSessionRequest;
import com.etm.dto.response.MeetSessionResponse;
import com.etm.service.MeetSessionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class MeetSessionController {

    @Autowired
    private MeetSessionService meetSessionService;

    @PostMapping("/meet-sessions")
    @PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
    public ResponseEntity<MeetSessionResponse> saveSession(
            @RequestBody SaveMeetSessionRequest request,
            Principal principal) {
        return ResponseEntity.ok(meetSessionService.saveSession(request, principal.getName()));
    }

    @GetMapping("/meet-sessions")
    @PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
    public ResponseEntity<List<MeetSessionResponse>> getTeacherSessions(Principal principal) {
        return ResponseEntity.ok(meetSessionService.getTeacherSessions(principal.getName()));
    }

    @GetMapping("/meet-sessions/{id}")
    @PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
    public ResponseEntity<MeetSessionResponse> getSessionDetail(
            @PathVariable Long id,
            Principal principal) {
        return ResponseEntity.ok(meetSessionService.getSessionDetail(id, principal.getName()));
    }

    @GetMapping("/classes/{classId}/meet-sessions")
    @PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
    public ResponseEntity<List<MeetSessionResponse>> getClassSessions(
            @PathVariable Long classId,
            Principal principal) {
        return ResponseEntity.ok(meetSessionService.getClassSessions(classId, principal.getName()));
    }

    @PutMapping("/meet-sessions/{id}/notes")
    @PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
    public ResponseEntity<MeetSessionResponse> updateNotes(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            Principal principal) {
        SaveMeetSessionRequest req = SaveMeetSessionRequest.builder()
                .notes(body.get("notes"))
                .build();
        MeetSessionResponse detail = meetSessionService.getSessionDetail(id, principal.getName());
        req.setRoomId(detail.getRoomId());
        req.setTitle(detail.getTitle());
        req.setClassroomId(detail.getClassroomId());
        req.setScheduleId(detail.getScheduleId());
        req.setDurationSeconds(detail.getDurationSeconds());
        req.setParticipantCount(detail.getParticipantCount());
        return ResponseEntity.ok(meetSessionService.saveSession(req, principal.getName()));
    }
}
