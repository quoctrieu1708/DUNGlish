package com.etm.controller;

import com.etm.dto.response.ChatMessageResponse;
import com.etm.model.ChatMessage;
import com.etm.model.User;
import com.etm.repository.ChatMessageRepository;
import com.etm.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.time.LocalDateTime;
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
    public void sendMessage(@DestinationVariable String roomId, @Payload Map<String, String> payload, Principal principal) {
        String username = principal.getName();
        User sender = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        ChatMessage message = ChatMessage.builder()
                .roomId(roomId)
                .sender(sender)
                .content(payload.get("content"))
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
    }

    @GetMapping("/api/chat/{roomId}/history")
    public List<ChatMessageResponse> getChatHistory(@PathVariable String roomId) {
        List<ChatMessage> messages = chatMessageRepository.findTop50ByRoomIdOrderBySentAtDesc(roomId);
        return messages.stream()
                .map(m -> ChatMessageResponse.builder()
                        .id(m.getId())
                        .roomId(m.getRoomId())
                        .senderName(m.getSender().getFullName())
                        .senderId(m.getSender().getId())
                        .content(m.getContent())
                        .sentAt(m.getSentAt())
                        .build())
                .collect(Collectors.toList());
    }
}
