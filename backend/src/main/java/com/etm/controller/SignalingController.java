package com.etm.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.util.Map;

@Controller
public class SignalingController {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @MessageMapping("/room/{roomId}/signal")
    public void routeSignal(@DestinationVariable String roomId, @Payload Map<String, Object> payload) {
        messagingTemplate.convertAndSend("/topic/room/" + roomId, payload);
    }

    @MessageMapping("/signal/join/{roomId}")
    public void joinRoom(@DestinationVariable String roomId, @Payload Map<String, Object> payload) {
        messagingTemplate.convertAndSend("/topic/room/" + roomId, payload);
    }

    @MessageMapping("/signal/offer/{roomId}")
    public void sendOffer(@DestinationVariable String roomId, @Payload Map<String, Object> payload) {
        messagingTemplate.convertAndSend("/topic/room/" + roomId, payload);
    }

    @MessageMapping("/signal/answer/{roomId}")
    public void sendAnswer(@DestinationVariable String roomId, @Payload Map<String, Object> payload) {
        messagingTemplate.convertAndSend("/topic/room/" + roomId, payload);
    }

    @MessageMapping("/signal/ice/{roomId}")
    public void sendIceCandidate(@DestinationVariable String roomId, @Payload Map<String, Object> payload) {
        messagingTemplate.convertAndSend("/topic/room/" + roomId, payload);
    }

    @MessageMapping("/signal/leave/{roomId}")
    public void leaveRoom(@DestinationVariable String roomId, @Payload Map<String, Object> payload) {
        messagingTemplate.convertAndSend("/topic/room/" + roomId, payload);
    }
}
