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

    @Value("${daily.domain:dunglishclass}")
    private String dailyDomain;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .build();

    private final ObjectMapper objectMapper = new ObjectMapper();

    public Map<String, Object> getOrCreateDailyRoom(String roomId) {
        Map<String, Object> result = new HashMap<>();

        if (roomId == null || roomId.trim().isEmpty()) {
            result.put("success", false);
            result.put("message", "roomId is required");
            return result;
        }

        // Extract clean room name if a full Daily URL was accidentally passed
        String input = roomId.trim();
        if (input.contains(".daily.co/")) {
            String[] parts = input.split(".daily.co/");
            input = parts[parts.length - 1];
        }
        if (input.contains("?")) {
            input = input.split("\\?")[0];
        }

        // Sanitize roomId for Daily room name (lowercase, letters, numbers, dashes, max 50 chars)
        String cleanRoomName = input.toLowerCase().replaceAll("[^a-z0-9-]", "-");
        if (cleanRoomName.length() > 50) {
            cleanRoomName = cleanRoomName.substring(0, 50);
        }

        // 1. If dailyApiKey is present, check existing room or create via Daily.co REST API
        if (dailyApiKey != null && !dailyApiKey.trim().isEmpty()) {
            try {
                // First check if room already exists
                HttpRequest getReq = HttpRequest.newBuilder()
                        .uri(URI.create("https://api.daily.co/v1/rooms/" + cleanRoomName))
                        .header("Authorization", "Bearer " + dailyApiKey.trim())
                        .timeout(Duration.ofSeconds(6))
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
                    log.info("Found existing Daily room: {}", url);
                    return result;
                }

                // If not found (404), create the room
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

                HttpRequest createReq = HttpRequest.newBuilder()
                        .uri(URI.create("https://api.daily.co/v1/rooms"))
                        .header("Authorization", "Bearer " + dailyApiKey.trim())
                        .header("Content-Type", "application/json")
                        .timeout(Duration.ofSeconds(8))
                        .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                        .build();

                HttpResponse<String> createResp = httpClient.send(createReq, HttpResponse.BodyHandlers.ofString());

                if (createResp.statusCode() == 200 || createResp.statusCode() == 201) {
                    JsonNode node = objectMapper.readTree(createResp.body());
                    String url = node.path("url").asText();
                    result.put("success", true);
                    result.put("url", url);
                    result.put("roomName", cleanRoomName);
                    result.put("provider", "daily");
                    log.info("Successfully created Daily room via API: {}", url);
                    return result;
                } else {
                    log.warn("Daily API room creation returned status {}: {}", createResp.statusCode(), createResp.body());
                }
            } catch (Exception e) {
                log.error("Error communicating with Daily REST API", e);
            }
        }

        // 2. Fallback to configured dailyDomain (default: dunglishclass.daily.co)
        String domainToUse = (dailyDomain != null && !dailyDomain.trim().isEmpty()) ? dailyDomain : "dunglishclass";
        String cleanDomain = domainToUse.trim()
                .replace("https://", "")
                .replace("http://", "")
                .replace(".daily.co", "")
                .replaceAll("/.*", "");

        if (cleanDomain.equals("dunglish")) {
            cleanDomain = "dunglishclass";
        }

        result.put("success", true);
        result.put("url", "https://" + cleanDomain + ".daily.co/" + cleanRoomName);
        result.put("roomName", cleanRoomName);
        result.put("provider", "daily");
        return result;
    }

    public Map<String, Object> checkDailyStatus() {
        Map<String, Object> status = new HashMap<>();
        status.put("domain", dailyDomain);
        status.put("hasApiKey", dailyApiKey != null && !dailyApiKey.trim().isEmpty());

        if (dailyApiKey != null && !dailyApiKey.trim().isEmpty()) {
            try {
                HttpRequest testReq = HttpRequest.newBuilder()
                        .uri(URI.create("https://api.daily.co/v1/rooms?limit=1"))
                        .header("Authorization", "Bearer " + dailyApiKey.trim())
                        .timeout(Duration.ofSeconds(6))
                        .GET()
                        .build();

                HttpResponse<String> testResp = httpClient.send(testReq, HttpResponse.BodyHandlers.ofString());
                status.put("apiStatusCode", testResp.statusCode());
                status.put("apiKeyValid", testResp.statusCode() == 200);
            } catch (Exception e) {
                status.put("apiKeyValid", false);
                status.put("apiError", e.getMessage());
            }
        } else {
            status.put("apiKeyValid", false);
            status.put("message", "Using domain-based rooms without API Key");
        }

        return status;
    }
}
