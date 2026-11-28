package com.starlight.roomservice.controller;

import com.starlight.roomservice.config.RequireRole;
import com.starlight.roomservice.model.MaintenanceRequest;
import com.starlight.roomservice.model.Room;
import com.starlight.roomservice.repository.MaintenanceRequestRepository;
import com.starlight.roomservice.repository.RoomRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@SuppressWarnings("null")
@RestController
@RequestMapping("/api/maintenance")
public class MaintenanceController {

    private final MaintenanceRequestRepository requestRepository;
    private final RoomRepository roomRepository;

    public MaintenanceController(MaintenanceRequestRepository requestRepository, RoomRepository roomRepository) {
        this.requestRepository = requestRepository;
        this.roomRepository = roomRepository;
    }

    @GetMapping("/requests")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST", "MAINTENANCE_STAFF", "HOUSEKEEPING_STAFF"})
    public List<MaintenanceRequest> getAllRequests() {
        return requestRepository.findByOrderByCreatedAtDesc();
    }

    @GetMapping("/my-requests")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "MAINTENANCE_STAFF"})
    public List<MaintenanceRequest> getMyRequests(@RequestHeader(value = "X-User-Id", required = false) Long userId) {
        if (userId != null) {
            List<MaintenanceRequest> own = requestRepository.findByAssignedToOrderByCreatedAtDesc(userId);
            if (!own.isEmpty()) return own;
        }
        return requestRepository.findByOrderByCreatedAtDesc();
    }

    @PostMapping("/requests")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST", "HOUSEKEEPING_STAFF", "MAINTENANCE_STAFF", "GUEST"})
    @CacheEvict(value = "rooms", allEntries = true)
    @Transactional
    public ResponseEntity<?> createRequest(
            @RequestHeader(value = "X-User-Id", required = false) Long actorId,
            @RequestHeader(value = "X-Username", required = false) String actorName,
            @RequestBody Map<String, Object> payload) {
        Long roomId = Long.valueOf(String.valueOf(payload.get("roomId")));
        Room room = roomRepository.findById(roomId).orElse(null);
        if (room == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Room not found"));
        }

        MaintenanceRequest req = new MaintenanceRequest();
        req.setRoom(room);
        req.setReportedBy(actorId);
        req.setReportedByName(actorName != null ? actorName : "Staff");
        req.setDescription(String.valueOf(payload.getOrDefault("description", "Facility inspection requested")));
        String priority = String.valueOf(payload.getOrDefault("priority", "MEDIUM")).toUpperCase();
        req.setPriority(priority);
        req.setMaintenanceStatus("OPEN");

        // Business Rule: Rooms under CRITICAL maintenance must not be available for new bookings
        if ("CRITICAL".equals(priority) || "HIGH".equals(priority)) {
            room.setRoomStatus("MAINTENANCE");
            room.setAvailable(false);
            roomRepository.save(room);
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(requestRepository.save(req));
    }

    @PutMapping("/requests/{id}/assign")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER"})
    @Transactional
    public ResponseEntity<?> assignRequest(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        MaintenanceRequest req = requestRepository.findById(id).orElse(null);
        if (req == null) return ResponseEntity.notFound().build();
        if (payload.get("assignedTo") != null) {
            req.setAssignedTo(Long.valueOf(String.valueOf(payload.get("assignedTo"))));
        }
        req.setAssignedToName(String.valueOf(payload.getOrDefault("assignedToName", "David Vance")));
        req.setMaintenanceStatus("IN_PROGRESS");
        return ResponseEntity.ok(requestRepository.save(req));
    }

    @PutMapping("/requests/{id}/status")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "MAINTENANCE_STAFF"})
    @CacheEvict(value = "rooms", allEntries = true)
    @Transactional
    public ResponseEntity<?> updateStatus(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        MaintenanceRequest req = requestRepository.findById(id).orElse(null);
        if (req == null) return ResponseEntity.notFound().build();

        String status = String.valueOf(payload.getOrDefault("maintenanceStatus", "IN_PROGRESS")).toUpperCase();
        req.setMaintenanceStatus(status);
        if (payload.containsKey("repairNotes")) req.setRepairNotes(String.valueOf(payload.get("repairNotes")));
        if (payload.containsKey("expenseAmount")) {
            req.setExpenseAmount(new BigDecimal(String.valueOf(payload.get("expenseAmount"))));
        }
        if ("COMPLETED".equals(status) || "CLOSED".equals(status)) {
            req.setCompletedAt(LocalDateTime.now());
            Room room = req.getRoom();
            List<MaintenanceRequest> openCritical = requestRepository.findByRoomIdAndPriorityAndMaintenanceStatusNotIn(
                    room.getId(), "CRITICAL", List.of("COMPLETED", "CLOSED"));
            if (openCritical.isEmpty() && "MAINTENANCE".equals(room.getRoomStatus())) {
                room.setRoomStatus("AVAILABLE");
                room.setAvailable(true);
                roomRepository.save(room);
            }
        }
        return ResponseEntity.ok(requestRepository.save(req));
    }
}
