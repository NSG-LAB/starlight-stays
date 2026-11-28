package com.starlight.userservice.controller;

import com.starlight.userservice.config.RequireRole;
import com.starlight.userservice.entity.*;
import com.starlight.userservice.repository.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@SuppressWarnings("null")
@RestController
@RequestMapping("/api/users")
public class AdminUserController {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final GuestProfileRepository guestProfileRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminUserController(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PermissionRepository permissionRepository,
            GuestProfileRepository guestProfileRepository,
            AuditLogRepository auditLogRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.permissionRepository = permissionRepository;
        this.guestProfileRepository = guestProfileRepository;
        this.auditLogRepository = auditLogRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping("/admin/users")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST"})
    public List<User> listUsers(@RequestParam(required = false) String role) {
        if (role != null && !role.isBlank()) {
            return userRepository.findByRoleEntityRoleNameAndDeletedAtIsNull(role);
        }
        return userRepository.findByDeletedAtIsNull();
    }

    @PostMapping("/admin/users")
    @RequireRole({"SUPER_ADMIN", "RECEPTIONIST"})
    @Transactional
    public ResponseEntity<?> createUser(
            @RequestHeader(value = "X-User-Id", required = false) Long actorId,
            @RequestHeader(value = "X-Username", required = false) String actorName,
            @RequestHeader(value = "X-User-Role", required = false) String actorRole,
            @RequestBody Map<String, String> payload,
            HttpServletRequest request) {
        String requestedRole = payload.getOrDefault("role", "GUEST");
        // Receptionists can only register GUEST accounts
        if ("RECEPTIONIST".equalsIgnoreCase(actorRole) && !"GUEST".equalsIgnoreCase(requestedRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "Receptionists can only register GUEST accounts"));
        }

        String username = payload.getOrDefault("username", "").trim();
        String email = payload.getOrDefault("email", "").trim();
        String password = payload.getOrDefault("password", "Welcome@123");
        if (username.isEmpty() || userRepository.findByUsername(username).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Username is missing or already exists"));
        }

        Role role = roleRepository.findByRoleName(requestedRole)
                .orElseThrow(() -> new RuntimeException("Role not found: " + requestedRole));

        User user = new User();
        user.setUsername(username);
        user.setFullName(payload.getOrDefault("fullName", username));
        user.setEmail(email.isEmpty() ? username + "@starlightstays.luxury" : email);
        user.setPhone(payload.getOrDefault("phone", ""));
        user.setPassword(passwordEncoder.encode(password));
        user.setRoleEntity(role);
        user.setAccountStatus("ACTIVE");
        User saved = userRepository.save(user);

        if ("GUEST".equalsIgnoreCase(requestedRole)) {
            GuestProfile gp = new GuestProfile();
            gp.setUser(saved);
            gp.setAddress(payload.getOrDefault("address", ""));
            gp.setIdentificationType(payload.getOrDefault("identificationType", "PASSPORT"));
            gp.setIdentificationNumber(payload.getOrDefault("identificationNumber", ""));
            guestProfileRepository.save(gp);
        }

        auditLogRepository.save(new AuditLog(actorId, actorName, "USER_CREATED", "USERS",
                String.valueOf(saved.getId()), "Created user " + saved.getUsername() + " with role " + requestedRole,
                request.getRemoteAddr()));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/admin/users/{id}/role")
    @RequireRole({"SUPER_ADMIN"})
    @Transactional
    public ResponseEntity<?> assignRole(
            @PathVariable Long id,
            @RequestBody Map<String, String> payload,
            @RequestHeader(value = "X-User-Id", required = false) Long actorId,
            @RequestHeader(value = "X-Username", required = false) String actorName,
            HttpServletRequest request) {
        User target = userRepository.findById(id).orElse(null);
        if (target == null) return ResponseEntity.notFound().build();

        String newRoleName = payload.get("role");
        Role role = roleRepository.findByRoleName(newRoleName).orElse(null);
        if (role == null) return ResponseEntity.badRequest().body(Map.of("error", "Invalid role: " + newRoleName));

        target.setRoleEntity(role);
        userRepository.save(target);
        auditLogRepository.save(new AuditLog(actorId, actorName, "ROLE_ASSIGNED", "USERS",
                String.valueOf(id), "Assigned role " + newRoleName + " to " + target.getUsername(),
                request.getRemoteAddr()));
        return ResponseEntity.ok(target);
    }

    @PutMapping("/admin/users/{id}/status")
    @RequireRole({"SUPER_ADMIN"})
    @Transactional
    public ResponseEntity<?> updateAccountStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> payload,
            @RequestHeader(value = "X-User-Id", required = false) Long actorId,
            @RequestHeader(value = "X-Username", required = false) String actorName,
            HttpServletRequest request) {
        User target = userRepository.findById(id).orElse(null);
        if (target == null) return ResponseEntity.notFound().build();

        String status = payload.getOrDefault("accountStatus", "ACTIVE").toUpperCase();
        target.setAccountStatus(status);
        userRepository.save(target);
        auditLogRepository.save(new AuditLog(actorId, actorName, "ACCOUNT_STATUS_CHANGED", "USERS",
                String.valueOf(id), "Changed status to " + status, request.getRemoteAddr()));
        return ResponseEntity.ok(target);
    }

    @DeleteMapping("/admin/users/{id}")
    @RequireRole({"SUPER_ADMIN"})
    @Transactional
    public ResponseEntity<?> softDeleteUser(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Id", required = false) Long actorId,
            @RequestHeader(value = "X-Username", required = false) String actorName,
            HttpServletRequest request) {
        User target = userRepository.findById(id).orElse(null);
        if (target == null) return ResponseEntity.notFound().build();
        target.setAccountStatus("INACTIVE");
        target.setDeletedAt(LocalDateTime.now());
        userRepository.save(target);
        auditLogRepository.save(new AuditLog(actorId, actorName, "USER_SOFT_DELETED", "USERS",
                String.valueOf(id), "Deactivated user " + target.getUsername(), request.getRemoteAddr()));
        return ResponseEntity.ok(Map.of("message", "User deactivated"));
    }

    @GetMapping("/admin/roles")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER"})
    public List<Role> listRoles() {
        return roleRepository.findAll();
    }

    @GetMapping("/admin/permissions")
    @RequireRole({"SUPER_ADMIN"})
    public List<Permission> listPermissions() {
        return permissionRepository.findAll();
    }

    @GetMapping("/admin/audit-logs")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER"})
    public List<AuditLog> getAuditLogs(@RequestParam(required = false) String module) {
        if (module != null && !module.isBlank()) {
            return auditLogRepository.findByModuleNameOrderByTimestampDesc(module);
        }
        return auditLogRepository.findTop100ByOrderByTimestampDesc();
    }

    @PostMapping("/audit")
    public ResponseEntity<AuditLog> recordAudit(@RequestBody AuditLog entry, HttpServletRequest request) {
        if (entry.getIpAddress() == null) entry.setIpAddress(request.getRemoteAddr());
        if (entry.getTimestamp() == null) entry.setTimestamp(LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(auditLogRepository.save(entry));
    }
}
