package com.starlight.bookingservice.client;

import com.starlight.bookingservice.dto.RoomDto;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Service
public class RoomClient {

    private final RestTemplate restTemplate;

    public RoomClient(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    @CircuitBreaker(name = "roomServiceCB", fallbackMethod = "roomFallback")
    public RoomDto getRoomById(Long roomId) {
        try {
            return restTemplate.getForObject("http://ROOM-SERVICE/api/rooms/" + roomId, RoomDto.class);
        } catch (org.springframework.web.client.HttpClientErrorException.NotFound e) {
            return null;
        }
    }

    public void updateRoomStatus(Long roomId, String roomStatus, boolean available) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("X-User-Role", "RECEPTIONIST");
            HttpEntity<Map<String, Object>> req = new HttpEntity<>(
                    Map.of("roomStatus", roomStatus, "available", available), headers);
            restTemplate.put("http://ROOM-SERVICE/api/rooms/" + roomId + "/status", req);
        } catch (Exception ignored) {
        }
    }

    public void createHousekeepingTask(Long roomId, String notes) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("X-User-Role", "RECEPTIONIST");
            HttpEntity<Map<String, Object>> req = new HttpEntity<>(
                    Map.of("roomId", roomId, "taskStatus", "DIRTY", "notes", notes), headers);
            restTemplate.postForEntity("http://ROOM-SERVICE/api/housekeeping/tasks", req, String.class);
        } catch (Exception ignored) {
        }
    }

    public RoomDto roomFallback(Long roomId, Throwable t) {
        if (t instanceof org.springframework.web.client.HttpClientErrorException.NotFound) {
            return null;
        }
        RoomDto fallbackRoom = new RoomDto();
        fallbackRoom.setId(roomId);
        fallbackRoom.setPropertyName("Fallback Suite (Service Degraded)");
        fallbackRoom.setNightlyRate(500.0);
        fallbackRoom.setAvailable(true);
        return fallbackRoom;
    }
}
