package com.etm.controller;

import com.etm.dto.response.ChatMessageResponse;
import com.etm.model.ChatMessage;
import com.etm.model.User;
import com.etm.repository.ChatMessageRepository;
import com.etm.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
public class ChatController {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private ChatMessageRepository chatMessageRepository;

    @Autowired
    private UserRepository userRepository;

    @MessageMapping("/chat/send/{roomId}")
    public void sendMessage(@DestinationVariable String roomId, @Payload Map<String, Object> payload, Principal principal) {
        processAndBroadcastMessage(roomId, payload, principal);
    }

    @PostMapping("/api/chat/{roomId}/send")
    public ResponseEntity<ChatMessageResponse> sendChatMessageRest(
            @PathVariable String roomId,
            @RequestBody Map<String, Object> payload,
            Principal principal) {
        ChatMessageResponse response = processAndBroadcastMessage(roomId, payload, principal);
        return ResponseEntity.ok(response);
    }

    private ChatMessageResponse processAndBroadcastMessage(String roomId, Map<String, Object> payload, Principal principal) {
        String username = null;
        if (principal != null) {
            username = principal.getName();
        }
        if (username == null && payload.containsKey("username")) {
            username = String.valueOf(payload.get("username"));
        }

        User sender = null;
        if (username != null) {
            sender = userRepository.findByUsername(username).orElse(null);
        }
        if (sender == null && payload.containsKey("senderId")) {
            try {
                Long senderId = Long.parseLong(String.valueOf(payload.get("senderId")));
                sender = userRepository.findById(senderId).orElse(null);
            } catch (Exception ignored) {}
        }
        if (sender == null) {
            sender = userRepository.findAll().stream().findFirst()
                    .orElseThrow(() -> new RuntimeException("No user found"));
        }

        String content = payload.get("content") != null ? String.valueOf(payload.get("content")) : "";
        ChatMessage message = ChatMessage.builder()
                .roomId(roomId)
                .sender(sender)
                .content(content)
                .sentAt(LocalDateTime.now())
                .build();

        message = chatMessageRepository.save(message);

        ChatMessageResponse response = ChatMessageResponse.builder()
                .id(message.getId())
                .roomId(message.getRoomId())
                .senderName(sender.getFullName())
                .senderId(sender.getId())
                .content(message.getContent())
                .sentAt(message.getSentAt())
                .build();

        messagingTemplate.convertAndSend("/topic/chat/" + roomId, response);
        return response;
    }

    @GetMapping("/api/chat/{roomId}/history")
    public List<ChatMessageResponse> getChatHistory(@PathVariable String roomId) {
        List<ChatMessage> messages = chatMessageRepository.findByRoomIdOrderBySentAtAsc(roomId);
        if (messages.isEmpty()) {
            messages = chatMessageRepository.findTop50ByRoomIdOrderBySentAtDesc(roomId);
            Collections.reverse(messages);
        }
        return messages.stream()
                .map(m -> ChatMessageResponse.builder()
                        .id(m.getId())
                        .roomId(m.getRoomId())
                        .senderName(m.getSender() != null ? m.getSender().getFullName() : "Người dùng")
                        .senderId(m.getSender() != null ? m.getSender().getId() : null)
                        .content(m.getContent())
                        .sentAt(m.getSentAt())
                        .build())
                .collect(Collectors.toList());
    }
}
