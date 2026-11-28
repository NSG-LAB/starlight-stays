package com.starlight.userservice.config;

import com.starlight.userservice.entity.*;
import com.starlight.userservice.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Configuration
public class DataSeeder {

    @Bean
    @Transactional
    CommandLineRunner initDatabase(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PermissionRepository permissionRepository,
            GuestProfileRepository guestProfileRepository,
            PasswordEncoder passwordEncoder) {
        return args -> {
            // 1. Seed Granular Permissions
            Map<String, Permission> perms = new LinkedHashMap<>();
            List<String[]> permDefs = List.of(
                new String[]{"USER_MANAGE", "USERS", "Create, edit, deactivate users and assign roles"},
                new String[]{"USER_REGISTER_GUEST", "USERS", "Register new guest accounts"},
                new String[]{"ROLE_MANAGE", "USERS", "Manage roles and permissions"},
                new String[]{"AUDIT_VIEW", "AUDIT", "View system audit logs"},
                new String[]{"ROOM_VIEW", "ROOMS", "View rooms and availability"},
                new String[]{"ROOM_MANAGE", "ROOMS", "Create, edit rooms, categories and pricing"},
                new String[]{"BOOKING_VIEW_ALL", "BOOKINGS", "View all hotel reservations"},
                new String[]{"BOOKING_VIEW_OWN", "BOOKINGS", "View personal reservations"},
                new String[]{"BOOKING_CREATE", "BOOKINGS", "Create new reservations"},
                new String[]{"BOOKING_MODIFY", "BOOKINGS", "Modify or cancel reservations"},
                new String[]{"CHECKIN_PERFORM", "BOOKINGS", "Perform guest check-in and room allocation"},
                new String[]{"CHECKOUT_PERFORM", "BOOKINGS", "Perform guest check-out and final billing"},
                new String[]{"PAYMENT_VIEW_ALL", "PAYMENTS", "View all financial transactions"},
                new String[]{"PAYMENT_PROCESS", "PAYMENTS", "Process and record payments"},
                new String[]{"PAYMENT_REFUND", "PAYMENTS", "Approve and issue refunds"},
                new String[]{"INVOICE_MANAGE", "INVOICES", "Generate and manage invoices"},
                new String[]{"REPORT_FINANCIAL", "REPORTS", "Generate daily/weekly/monthly financial reports"},
                new String[]{"REPORT_OPERATIONAL", "REPORTS", "View occupancy, revenue and staff analytics"},
                new String[]{"HOUSEKEEPING_VIEW", "HOUSEKEEPING", "View assigned rooms and cleaning schedules"},
                new String[]{"HOUSEKEEPING_ASSIGN", "HOUSEKEEPING", "Assign housekeeping tasks"},
                new String[]{"HOUSEKEEPING_UPDATE", "HOUSEKEEPING", "Update room cleaning status"},
                new String[]{"RESTAURANT_VIEW", "RESTAURANT", "View restaurant orders"},
                new String[]{"RESTAURANT_MANAGE", "RESTAURANT", "Create/update restaurant orders and bills"},
                new String[]{"MAINTENANCE_VIEW", "MAINTENANCE", "View maintenance requests"},
                new String[]{"MAINTENANCE_REPORT", "MAINTENANCE", "Report damaged facilities"},
                new String[]{"MAINTENANCE_UPDATE", "MAINTENANCE", "Accept and update repair status and expenses"},
                new String[]{"REVIEW_SUBMIT", "REVIEWS", "Submit ratings, reviews and complaints"},
                new String[]{"REVIEW_MODERATE", "REVIEWS", "Manage guest complaints and reviews"}
            );

            for (String[] def : permDefs) {
                Permission p = permissionRepository.findByPermissionName(def[0])
                        .orElseGet(() -> permissionRepository.save(new Permission(def[0], def[1], def[2])));
                perms.put(def[0], p);
            }

            // 2. Seed 8 Roles with Role-Permission Matrix
            Map<String, List<String>> roleMatrix = new LinkedHashMap<>();
            roleMatrix.put("SUPER_ADMIN", new ArrayList<>(perms.keySet()));
            roleMatrix.put("HOTEL_MANAGER", List.of(
                "ROOM_VIEW", "ROOM_MANAGE", "BOOKING_VIEW_ALL", "BOOKING_CREATE", "BOOKING_MODIFY",
                "CHECKIN_PERFORM", "CHECKOUT_PERFORM", "PAYMENT_VIEW_ALL", "PAYMENT_REFUND",
                "INVOICE_MANAGE", "REPORT_FINANCIAL", "REPORT_OPERATIONAL",
                "HOUSEKEEPING_VIEW", "HOUSEKEEPING_ASSIGN", "MAINTENANCE_VIEW", "MAINTENANCE_REPORT",
                "RESTAURANT_VIEW", "REVIEW_MODERATE", "AUDIT_VIEW"
            ));
            roleMatrix.put("RECEPTIONIST", List.of(
                "USER_REGISTER_GUEST", "ROOM_VIEW", "BOOKING_VIEW_ALL", "BOOKING_CREATE", "BOOKING_MODIFY",
                "CHECKIN_PERFORM", "CHECKOUT_PERFORM", "PAYMENT_PROCESS", "INVOICE_MANAGE",
                "HOUSEKEEPING_VIEW", "HOUSEKEEPING_ASSIGN", "MAINTENANCE_REPORT", "RESTAURANT_VIEW"
            ));
            roleMatrix.put("GUEST", List.of(
                "ROOM_VIEW", "BOOKING_VIEW_OWN", "BOOKING_CREATE", "BOOKING_MODIFY",
                "PAYMENT_PROCESS", "REVIEW_SUBMIT"
            ));
            roleMatrix.put("HOUSEKEEPING_STAFF", List.of(
                "ROOM_VIEW", "HOUSEKEEPING_VIEW", "HOUSEKEEPING_UPDATE", "MAINTENANCE_REPORT"
            ));
            roleMatrix.put("ACCOUNTANT", List.of(
                "PAYMENT_VIEW_ALL", "PAYMENT_PROCESS", "PAYMENT_REFUND", "INVOICE_MANAGE",
                "REPORT_FINANCIAL", "REPORT_OPERATIONAL", "BOOKING_VIEW_ALL"
            ));
            roleMatrix.put("RESTAURANT_STAFF", List.of(
                "ROOM_VIEW", "RESTAURANT_VIEW", "RESTAURANT_MANAGE"
            ));
            roleMatrix.put("MAINTENANCE_STAFF", List.of(
                "ROOM_VIEW", "MAINTENANCE_VIEW", "MAINTENANCE_REPORT", "MAINTENANCE_UPDATE"
            ));

            Map<String, String> roleDescs = Map.of(
                "SUPER_ADMIN", "Complete system access, user/role management, policies & audit logs",
                "HOTEL_MANAGER", "Hotel analytics, pricing, reservations, staff & financial oversight",
                "RECEPTIONIST", "Guest registration, reservations, check-in/out, room allocation & billing",
                "GUEST", "Search rooms, book stays, pay, download invoices & submit reviews",
                "HOUSEKEEPING_STAFF", "Assigned rooms, cleaning schedules, room status & damage reports",
                "ACCOUNTANT", "Financial transactions, invoices, payment verification & reports",
                "RESTAURANT_STAFF", "Food orders, room-linked dining bills & kitchen status tracking",
                "MAINTENANCE_STAFF", "Repair requests, facility fixes & maintenance expense tracking"
            );

            Map<String, Role> savedRoles = new LinkedHashMap<>();
            for (var entry : roleMatrix.entrySet()) {
                String rName = entry.getKey();
                Role role = roleRepository.findByRoleName(rName)
                        .orElseGet(() -> new Role(rName, roleDescs.get(rName)));
                role.setDescription(roleDescs.get(rName));
                Set<Permission> rolePerms = new HashSet<>();
                for (String pName : entry.getValue()) {
                    if (perms.containsKey(pName)) rolePerms.add(perms.get(pName));
                }
                role.setPermissions(rolePerms);
                savedRoles.put(rName, roleRepository.save(role));
            }

            // 3. Upgrade legacy admin if present & seed all 8 dev test accounts
            seedUser(userRepository, guestProfileRepository, passwordEncoder,
                    "admin", "Alexander Vance", "admin@starlightstays.luxury", "+1-555-0100",
                    "password", savedRoles.get("SUPER_ADMIN"), false);
            seedUser(userRepository, guestProfileRepository, passwordEncoder,
                    "manager", "Victoria Sterling", "manager@starlightstays.luxury", "+1-555-0101",
                    "Manager@123", savedRoles.get("HOTEL_MANAGER"), false);
            seedUser(userRepository, guestProfileRepository, passwordEncoder,
                    "receptionist", "Clara Beaumont", "reception@starlightstays.luxury", "+1-555-0102",
                    "Reception@123", savedRoles.get("RECEPTIONIST"), false);
            seedUser(userRepository, guestProfileRepository, passwordEncoder,
                    "guest", "Rahul Kumar", "guest@starlightstays.luxury", "+1-555-0103",
                    "Guest@123", savedRoles.get("GUEST"), true);
            seedUser(userRepository, guestProfileRepository, passwordEncoder,
                    "housekeeping", "Elena Morales", "housekeeping@starlightstays.luxury", "+1-555-0104",
                    "House@123", savedRoles.get("HOUSEKEEPING_STAFF"), false);
            seedUser(userRepository, guestProfileRepository, passwordEncoder,
                    "accountant", "Marcus Chen", "accountant@starlightstays.luxury", "+1-555-0105",
                    "Account@123", savedRoles.get("ACCOUNTANT"), false);
            seedUser(userRepository, guestProfileRepository, passwordEncoder,
                    "restaurant", "Chef Antoine Laurent", "restaurant@starlightstays.luxury", "+1-555-0106",
                    "Chef@123", savedRoles.get("RESTAURANT_STAFF"), false);
            seedUser(userRepository, guestProfileRepository, passwordEncoder,
                    "maintenance", "David Vance", "maintenance@starlightstays.luxury", "+1-555-0107",
                    "Fix@123", savedRoles.get("MAINTENANCE_STAFF"), false);
        };
    }

    private void seedUser(
            UserRepository userRepository,
            GuestProfileRepository guestProfileRepository,
            PasswordEncoder passwordEncoder,
            String username, String fullName, String email, String phone,
            String rawPassword, Role role, boolean createGuestProfile) {
        User user = userRepository.findByUsername(username).orElseGet(User::new);
        boolean isNew = (user.getId() == null);
        user.setUsername(username);
        if (user.getFullName() == null) user.setFullName(fullName);
        if (user.getEmail() == null) user.setEmail(email);
        if (user.getPhone() == null) user.setPhone(phone);
        // Hash if new or if legacy plaintext password
        if (isNew || (user.getPassword() != null && !user.getPassword().startsWith("$2"))) {
            user.setPassword(passwordEncoder.encode(rawPassword));
        }
        user.setRoleEntity(role);
        if (user.getAccountStatus() == null) user.setAccountStatus("ACTIVE");
        User saved = userRepository.save(user);

        if (createGuestProfile && guestProfileRepository.findByUserId(saved.getId()).isEmpty()) {
            GuestProfile profile = new GuestProfile();
            profile.setUser(saved);
            profile.setAddress("42 Celestial Avenue, Sky Harbor");
            profile.setIdentificationType("PASSPORT");
            profile.setIdentificationNumber("SL-99887766");
            guestProfileRepository.save(profile);
        }
    }
}
