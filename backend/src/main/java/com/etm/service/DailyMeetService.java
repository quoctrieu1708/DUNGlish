package com.etm.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Service
public class DailyMeetService {

    private static final Logger log = LoggerFactory.getLogger(DailyMeetService.class);

    @Value("${daily.api-key:}")
    private String dailyApiKey;

    @Value("${daily.domain:}")
    private String dailyDomain;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private final ObjectMapper objectMapper = new ObjectMapper();

    public Map<String, Object> getOrCreateDailyRoom(String roomId) {
        Map<String, Object> result = new HashMap<>();

        if (roomId == null || roomId.trim().isEmpty()) {
            result.put("success", false);
            result.put("message", "roomId is required");
            return result;
        }

        // Sanitize roomId for Daily room name (lowercase, letters, numbers, dashes, max 50 chars)
        String cleanRoomName = roomId.toLowerCase().replaceAll("[^a-z0-9-]", "-");
        if (cleanRoomName.length() > 50) {
            cleanRoomName = cleanRoomName.substring(0, 50);
        }

        // 1. If dailyApiKey is present, create or fetch the room via Daily.co REST API
        if (dailyApiKey != null && !dailyApiKey.trim().isEmpty()) {
            try {
                Map<String, Object> payload = new HashMap<>();
                payload.put("name", cleanRoomName);
                payload.put("privacy", "public");

                Map<String, Object> properties = new HashMap<>();
                properties.put("enable_screenshare", true);
                properties.put("enable_chat", true);
                properties.put("enable_knocking", false);
                properties.put("start_video_off", false);
                properties.put("start_audio_off", false);
                payload.put("properties", properties);

                String jsonBody = objectMapper.writeValueAsString(payload);

                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create("https://api.daily.co/v1/rooms"))
                        .header("Authorization", "Bearer " + dailyApiKey.trim())
                        .header("Content-Type", "application/json")
                        .timeout(Duration.ofSeconds(10))
                        .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                        .build();

                HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

                if (response.statusCode() == 200 || response.statusCode() == 201) {
                    JsonNode node = objectMapper.readTree(response.body());
                    String url = node.path("url").asText();
                    result.put("success", true);
                    result.put("url", url);
                    result.put("roomName", cleanRoomName);
                    result.put("provider", "daily");
                    log.info("Successfully created Daily room: {}", url);
                    return result;
                } else if (response.statusCode() == 400 && response.body().contains("already exists")) {
                    // Room already exists, fetch room details
                    HttpRequest getReq = HttpRequest.newBuilder()
                            .uri(URI.create("https://api.daily.co/v1/rooms/" + cleanRoomName))
                            .header("Authorization", "Bearer " + dailyApiKey.trim())
                            .timeout(Duration.ofSeconds(10))
                            .GET()
                            .build();

                    HttpResponse<String> getResp = httpClient.send(getReq, HttpResponse.BodyHandlers.ofString());
                    if (getResp.statusCode() == 200) {
                        JsonNode node = objectMapper.readTree(getResp.body());
                        String url = node.path("url").asText();
                        result.put("success", true);
                        result.put("url", url);
                        result.put("roomName", cleanRoomName);
                        result.put("provider", "daily");
                        return result;
                    }
                } else {
                    log.warn("Daily API responded with status {}: {}", response.statusCode(), response.body());
                }
            } catch (Exception e) {
                log.error("Error creating Daily room via REST API", e);
            }
        }

        // 2. If dailyDomain is configured (e.g. dunglish.daily.co)
        if (dailyDomain != null && !dailyDomain.trim().isEmpty()) {
            String cleanDomain = dailyDomain.trim()
                    .replace("https://", "")
                    .replace("http://", "")
                    .replace(".daily.co", "")
                    .replaceAll("/.*", "");

            result.put("success", true);
            result.put("url", "https://" + cleanDomain + ".daily.co/" + cleanRoomName);
            result.put("roomName", cleanRoomName);
            result.put("provider", "daily");
            return result;
        }

        result.put("success", false);
        result.put("message", "DAILY_API_KEY or DAILY_DOMAIN not yet configured on backend");
        return result;
    }
}
