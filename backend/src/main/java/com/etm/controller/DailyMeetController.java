package com.etm.controller;

import com.etm.service.DailyMeetService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/meet/daily")
@CrossOrigin(origins = "*")
public class DailyMeetController {

    @Autowired
    private DailyMeetService dailyMeetService;

    @GetMapping("/room")
    public ResponseEntity<?> getOrCreateRoom(@RequestParam String roomId) {
        Map<String, Object> roomData = dailyMeetService.getOrCreateDailyRoom(roomId);
        return ResponseEntity.ok(roomData);
    }

    @GetMapping("/status")
    public ResponseEntity<?> getDailyStatus() {
        return ResponseEntity.ok(dailyMeetService.checkDailyStatus());
    }
}
