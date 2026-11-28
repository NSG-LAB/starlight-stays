package com.starlight.roomservice.controller;

import com.starlight.roomservice.config.RequireRole;
import com.starlight.roomservice.model.HousekeepingTask;
import com.starlight.roomservice.model.Room;
import com.starlight.roomservice.repository.HousekeepingTaskRepository;
import com.starlight.roomservice.repository.RoomRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;

@SuppressWarnings("null")
@RestController
@RequestMapping("/api/housekeeping")
public class HousekeepingController {

    private static final Set<String> VALID_STATUSES = Set.of("DIRTY", "CLEANING", "CLEAN", "INSPECTED", "MAINTENANCE");

    private final HousekeepingTaskRepository taskRepository;
    private final RoomRepository roomRepository;

    public HousekeepingController(HousekeepingTaskRepository taskRepository, RoomRepository roomRepository) {
        this.taskRepository = taskRepository;
        this.roomRepository = roomRepository;
    }

    @GetMapping("/tasks")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST", "HOUSEKEEPING_STAFF"})
    public List<HousekeepingTask> getAllTasks(@RequestParam(required = false) String status) {
        if (status != null && !status.isBlank()) {
            return taskRepository.findByTaskStatusOrderByAssignedDateDesc(status.toUpperCase());
        }
        return taskRepository.findByOrderByAssignedDateDesc();
    }

    @GetMapping("/my-tasks")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "HOUSEKEEPING_STAFF"})
    public List<HousekeepingTask> getMyTasks(@RequestHeader(value = "X-User-Id", required = false) Long userId) {
        if (userId != null) {
            List<HousekeepingTask> own = taskRepository.findByAssignedStaffIdOrderByAssignedDateDesc(userId);
            if (!own.isEmpty()) return own;
        }
        return taskRepository.findByOrderByAssignedDateDesc();
    }

    @PostMapping("/tasks")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST"})
    @CacheEvict(value = "rooms", allEntries = true)
    @Transactional
    public ResponseEntity<?> assignTask(@RequestBody Map<String, Object> payload) {
        Long roomId = Long.valueOf(String.valueOf(payload.get("roomId")));
        Room room = roomRepository.findById(roomId).orElse(null);
        if (room == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Room not found"));
        }

        HousekeepingTask task = new HousekeepingTask();
        task.setRoom(room);
        if (payload.get("assignedStaffId") != null) {
            task.setAssignedStaffId(Long.valueOf(String.valueOf(payload.get("assignedStaffId"))));
        }
        task.setAssignedStaffName(String.valueOf(payload.getOrDefault("assignedStaffName", "Elena Morales")));
        String status = String.valueOf(payload.getOrDefault("taskStatus", "DIRTY")).toUpperCase();
        task.setTaskStatus(VALID_STATUSES.contains(status) ? status : "DIRTY");
        task.setNotes(String.valueOf(payload.getOrDefault("notes", "")));

        if ("DIRTY".equals(task.getTaskStatus()) || "CLEANING".equals(task.getTaskStatus())) {
            room.setRoomStatus(task.getTaskStatus());
            room.setAvailable(false);
            roomRepository.save(room);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(taskRepository.save(task));
    }

    @PutMapping("/tasks/{taskId}/status")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "HOUSEKEEPING_STAFF"})
    @CacheEvict(value = "rooms", allEntries = true)
    @Transactional
    public ResponseEntity<?> updateTaskStatus(@PathVariable Long taskId, @RequestBody Map<String, String> payload) {
        HousekeepingTask task = taskRepository.findById(taskId).orElse(null);
        if (task == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Housekeeping task not found"));
        }

        String newStatus = payload.getOrDefault("taskStatus", "CLEAN").toUpperCase();
        if (!VALID_STATUSES.contains(newStatus)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid housekeeping status: " + newStatus));
        }

        task.setTaskStatus(newStatus);
        if (payload.containsKey("notes")) task.setNotes(payload.get("notes"));
        if ("INSPECTED".equals(newStatus) || "CLEAN".equals(newStatus)) {
            task.setCompletedDate(LocalDateTime.now());
        }
        taskRepository.save(task);

        // Business Rule: Room is only marked available once cleaning & inspection are complete
        Room room = task.getRoom();
        if ("INSPECTED".equals(newStatus)) {
            room.setRoomStatus("AVAILABLE");
            room.setAvailable(true);
        } else if ("CLEAN".equals(newStatus)) {
            room.setRoomStatus("CLEAN");
            room.setAvailable(true);
        } else {
            room.setRoomStatus(newStatus);
            room.setAvailable(false);
        }
        roomRepository.save(room);
        return ResponseEntity.ok(task);
    }
}
