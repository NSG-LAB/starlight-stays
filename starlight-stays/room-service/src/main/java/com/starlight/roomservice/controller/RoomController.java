package com.starlight.roomservice.controller;

import com.starlight.roomservice.config.RequireRole;
import com.starlight.roomservice.model.Room;
import com.starlight.roomservice.model.RoomType;
import com.starlight.roomservice.repository.RoomRepository;
import com.starlight.roomservice.repository.RoomTypeRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@SuppressWarnings("null")
@RestController
@RequestMapping("/api")
public class RoomController {
    private final RoomRepository roomRepository;
    private final RoomTypeRepository roomTypeRepository;

    public RoomController(RoomRepository roomRepository, RoomTypeRepository roomTypeRepository) {
        this.roomRepository = roomRepository;
        this.roomTypeRepository = roomTypeRepository;
    }

    @Cacheable(value = "rooms", key = "'all_' + (#propertyName != null ? #propertyName : 'all')")
    @GetMapping("/rooms")
    public List<Room> getAllRooms(@RequestParam(required = false) String propertyName) {
        if (propertyName != null && !propertyName.trim().isEmpty()) {
            return roomRepository.findByPropertyNameAndIsAvailableTrue(propertyName);
        }
        return roomRepository.findByDeletedAtIsNull();
    }

    @GetMapping("/rooms/availability")
    public List<Room> getAvailableRoomsQuery(@RequestParam(required = false) String propertyName) {
        if (propertyName != null && !propertyName.trim().isEmpty()) {
            return roomRepository.findByPropertyNameAndIsAvailableTrue(propertyName);
        }
        return roomRepository.findByIsAvailableTrueAndDeletedAtIsNull();
    }

    @Cacheable(value = "rooms", key = "'avail_' + #propertyName")
    @GetMapping("/rooms/{propertyName}/available")
    public List<Room> getAvailableRooms(@PathVariable String propertyName) {
        return roomRepository.findByPropertyNameAndIsAvailableTrue(propertyName);
    }

    @Cacheable(value = "rooms", key = "'room_' + #id")
    @GetMapping("/rooms/{id}")
    public Room getRoom(@PathVariable Long id) {
        return roomRepository.findById(id).orElseThrow();
    }

    @CacheEvict(value = "rooms", allEntries = true)
    @PostMapping("/rooms")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER"})
    public Room addRoom(@RequestBody Room room) {
        if (room.getRoomStatus() == null) room.setRoomStatus("AVAILABLE");
        return roomRepository.save(room);
    }

    @CacheEvict(value = "rooms", allEntries = true)
    @PutMapping("/rooms/{id}")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER"})
    public ResponseEntity<Room> updateRoom(@PathVariable Long id, @RequestBody Map<String, Object> updates) {
        return roomRepository.findById(id).map(room -> {
            if (updates.containsKey("propertyName")) room.setPropertyName((String) updates.get("propertyName"));
            if (updates.containsKey("roomType")) room.setRoomType((String) updates.get("roomType"));
            if (updates.containsKey("nightlyRate")) room.setNightlyRate(new BigDecimal(String.valueOf(updates.get("nightlyRate"))));
            if (updates.containsKey("roomNumber")) room.setRoomNumber((String) updates.get("roomNumber"));
            if (updates.containsKey("floorNumber")) room.setFloorNumber(Integer.valueOf(String.valueOf(updates.get("floorNumber"))));
            if (updates.containsKey("available")) room.setAvailable(Boolean.parseBoolean(String.valueOf(updates.get("available"))));
            if (updates.containsKey("roomStatus")) room.setRoomStatus((String) updates.get("roomStatus"));
            return ResponseEntity.ok(roomRepository.save(room));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    /**
     * Internal/Staff status update used by Check-in, Check-out, Housekeeping & Maintenance.
     */
    @CacheEvict(value = "rooms", allEntries = true)
    @PutMapping("/rooms/{id}/status")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST", "HOUSEKEEPING_STAFF", "MAINTENANCE_STAFF"})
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
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER"})
    public RoomType createRoomType(@RequestBody RoomType rt) {
        return roomTypeRepository.save(rt);
    }
}
