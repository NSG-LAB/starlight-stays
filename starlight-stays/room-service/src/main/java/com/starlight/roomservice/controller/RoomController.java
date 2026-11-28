package com.starlight.roomservice.controller;

import com.starlight.roomservice.config.RequireRole;
import com.starlight.roomservice.model.Room;
import com.starlight.roomservice.model.RoomType;
import com.starlight.roomservice.repository.RoomRepository;
import com.starlight.roomservice.repository.RoomTypeRepository;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.net.InetAddress;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@SuppressWarnings("null")
@RestController
@RequestMapping("/api")
public class RoomController {
    private static final Logger log = LoggerFactory.getLogger(RoomController.class);

    private final RoomRepository roomRepository;
    private final RoomTypeRepository roomTypeRepository;
    private final RestTemplate restTemplate;

    @Value("${eureka.instance.instance-id:${spring.application.name}:${server.port}}")
    private String instanceId;

    public RoomController(RoomRepository roomRepository, RoomTypeRepository roomTypeRepository,
            RestTemplate restTemplate) {
        this.roomRepository = roomRepository;
        this.roomTypeRepository = roomTypeRepository;
        this.restTemplate = restTemplate;
    }

    private String resolvedInstanceId(HttpServletResponse response) {
        String host = "unknown";
        try {
            host = InetAddress.getLocalHost().getHostName();
        } catch (Exception ignored) {
        }
        String id = instanceId + "@" + host;
        if (response != null) {
            response.setHeader("X-Instance-Id", id);
        }
        return id;
    }

    @GetMapping("/rooms/instance")
    public Map<String, String> getInstanceInfo(HttpServletResponse response) {
        String id = resolvedInstanceId(response);
        log.info("Load-balanced /api/rooms/instance served by [{}]", id);
        return Map.of("service", "room-service", "instanceId", id);
    }

    @Cacheable(value = "rooms", key = "'all_' + (#propertyName != null ? #propertyName : 'all')")
    @GetMapping("/rooms")
    public List<Room> getAllRooms(@RequestParam(required = false) String propertyName, HttpServletResponse response) {
        String id = resolvedInstanceId(response);
        log.info("GET /api/rooms handled by instance [{}]", id);
        if (propertyName != null && !propertyName.trim().isEmpty()) {
            return roomRepository.findByPropertyNameAndIsAvailableTrue(propertyName);
        }
        return roomRepository.findByDeletedAtIsNull();
    }

    @GetMapping("/rooms/availability")
    public ResponseEntity<?> getAvailableRoomsQuery(
            @RequestParam(required = false) String propertyName,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) String checkIn,
            @RequestParam(required = false) String checkOut,
            HttpServletResponse response) {
        String inst = resolvedInstanceId(response);
        log.info("GET /api/rooms/availability (city={}, {} to {}) handled by [{}]", city, checkIn, checkOut, inst);

        List<Room> candidates = (propertyName != null && !propertyName.trim().isEmpty())
                ? roomRepository.findByPropertyNameAndIsAvailableTrue(propertyName)
                : roomRepository.findByIsAvailableTrueAndDeletedAtIsNull();

        if (city != null && !city.isBlank()) {
            String c = city.trim().toLowerCase();
            candidates = candidates.stream().filter(r ->
                    (r.getCity() != null && r.getCity().toLowerCase().contains(c)) ||
                    (r.getPropertyName() != null && r.getPropertyName().toLowerCase().contains(c)) ||
                    (r.getState() != null && r.getState().toLowerCase().contains(c))).toList();
        }
        if (category != null && !category.isBlank()) {
            candidates = candidates.stream().filter(r ->
                    r.getHotelCategory() != null && r.getHotelCategory().equalsIgnoreCase(category.trim())).toList();
        }
        if (minPrice != null) {
            candidates = candidates.stream().filter(r -> r.getNightlyRate() != null && r.getNightlyRate().compareTo(minPrice) >= 0).toList();
        }
        if (maxPrice != null) {
            candidates = candidates.stream().filter(r -> r.getNightlyRate() != null && r.getNightlyRate().compareTo(maxPrice) <= 0).toList();
        }

        if (checkIn != null && !checkIn.isBlank() && checkOut != null && !checkOut.isBlank()) {
            LocalDate inDate = LocalDate.parse(checkIn);
            LocalDate outDate = LocalDate.parse(checkOut);
            if (!outDate.isAfter(inDate)) {
                return ResponseEntity.badRequest().body(Map.of("error", "Check-out date must be after check-in date"));
            }
            try {
                Long[] bookedIds = restTemplate.getForObject(
                        "http://BOOKING-SERVICE/api/bookings/unavailable-rooms?checkIn=" + checkIn + "&checkOut="
                                + checkOut,
                        Long[].class);
                if (bookedIds != null && bookedIds.length > 0) {
                    Set<Long> excluded = new HashSet<>(Arrays.asList(bookedIds));
                    candidates = candidates.stream().filter(r -> !excluded.contains(r.getId())).toList();
                }
            } catch (Exception e) {
                log.warn("Could not query BOOKING-SERVICE for date overlaps: {}", e.getMessage());
            }
        }
        return ResponseEntity.ok(candidates);
    }

    @Cacheable(value = "rooms", key = "'avail_' + #propertyName")
    @GetMapping("/rooms/{propertyName}/available")
    public List<Room> getAvailableRooms(@PathVariable String propertyName) {
        return roomRepository.findByPropertyNameAndIsAvailableTrue(propertyName);
    }

    @Cacheable(value = "rooms", key = "'room_' + #id")
    @GetMapping("/rooms/{id}")
    public Room getRoom(@PathVariable Long id, HttpServletResponse response) {
        resolvedInstanceId(response);
        return roomRepository.findById(id)
                .filter(r -> r.getDeletedAt() == null)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Room not found"));
    }

    @CacheEvict(value = "rooms", allEntries = true)
    @PostMapping("/rooms")
    @RequireRole({ "SUPER_ADMIN", "HOTEL_MANAGER" })
    public Room addRoom(@RequestBody Room room) {
        if (room.getRoomStatus() == null)
            room.setRoomStatus("AVAILABLE");
        return roomRepository.save(room);
    }

    @CacheEvict(value = "rooms", allEntries = true)
    @PutMapping("/rooms/{id}")
    @RequireRole({ "SUPER_ADMIN", "HOTEL_MANAGER" })
    public ResponseEntity<Room> updateRoom(@PathVariable Long id, @RequestBody Map<String, Object> updates) {
        return roomRepository.findById(id).map(room -> {
            if (updates.containsKey("propertyName"))
                room.setPropertyName((String) updates.get("propertyName"));
            if (updates.containsKey("roomType"))
                room.setRoomType((String) updates.get("roomType"));
            if (updates.containsKey("nightlyRate"))
                room.setNightlyRate(new BigDecimal(String.valueOf(updates.get("nightlyRate"))));
            if (updates.containsKey("roomNumber"))
                room.setRoomNumber((String) updates.get("roomNumber"));
            if (updates.containsKey("floorNumber"))
                room.setFloorNumber(Integer.valueOf(String.valueOf(updates.get("floorNumber"))));
            if (updates.containsKey("available"))
                room.setAvailable(Boolean.parseBoolean(String.valueOf(updates.get("available"))));
            if (updates.containsKey("roomStatus"))
                room.setRoomStatus((String) updates.get("roomStatus"));
            if (updates.containsKey("city")) room.setCity((String) updates.get("city"));
            if (updates.containsKey("state")) room.setState((String) updates.get("state"));
            if (updates.containsKey("address")) room.setAddress((String) updates.get("address"));
            if (updates.containsKey("pinCode")) room.setPinCode((String) updates.get("pinCode"));
            if (updates.containsKey("hotelCategory")) room.setHotelCategory((String) updates.get("hotelCategory"));
            if (updates.containsKey("starRating")) room.setStarRating(Integer.valueOf(String.valueOf(updates.get("starRating"))));
            if (updates.containsKey("amenities")) room.setAmenities((String) updates.get("amenities"));
            return ResponseEntity.ok(roomRepository.save(room));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @CacheEvict(value = "rooms", allEntries = true)
    @DeleteMapping("/rooms/{id}")
    @RequireRole({ "SUPER_ADMIN", "HOTEL_MANAGER" })
    public ResponseEntity<?> deleteRoom(@PathVariable Long id) {
        return roomRepository.findById(id).map(room -> {
            room.setDeletedAt(LocalDateTime.now());
            room.setAvailable(false);
            room.setRoomStatus("INACTIVE");
            roomRepository.save(room);
            return ResponseEntity.ok(Map.of("message", "Room #" + id + " deactivated", "id", id));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @CacheEvict(value = "rooms", allEntries = true)
    @PutMapping("/rooms/{id}/status")
    @RequireRole({ "SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST", "HOUSEKEEPING_STAFF", "MAINTENANCE_STAFF" })
    public ResponseEntity<Room> updateRoomStatus(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        return roomRepository.findById(id).map(room -> {
            String status = String.valueOf(payload.getOrDefault("roomStatus", room.getRoomStatus())).toUpperCase();
            room.setRoomStatus(status);
            if (payload.containsKey("available")) {
                room.setAvailable(Boolean.parseBoolean(String.valueOf(payload.get("available"))));
            } else {
                room.setAvailable("AVAILABLE".equals(status) || "CLEAN".equals(status) || "INSPECTED".equals(status));
            }
            return ResponseEntity.ok(roomRepository.save(room));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/room-types")
    public List<RoomType> getAllRoomTypes() {
        return roomTypeRepository.findAll();
    }

    @PostMapping("/room-types")
    @RequireRole({ "SUPER_ADMIN", "HOTEL_MANAGER" })
    public RoomType createRoomType(@RequestBody RoomType rt) {
        return roomTypeRepository.save(rt);
    }
}
