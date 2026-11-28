package com.starlight.roomservice.config;

import com.starlight.roomservice.model.*;
import com.starlight.roomservice.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Configuration
public class RoomDataSeeder {

    @Bean
    @Transactional
    CommandLineRunner seedRooms(
            RoomRepository roomRepository,
            RoomTypeRepository roomTypeRepository,
            HousekeepingTaskRepository housekeepingTaskRepository,
            MaintenanceRequestRepository maintenanceRequestRepository) {
        return args -> {
            // 1. Seed Room Types
            Map<String, RoomType> types = new java.util.LinkedHashMap<>();
            List<Object[]> typeDefs = List.of(
                new Object[]{"Penthouse", "Panoramic sky penthouse with private observatory & heated plunge pool", 4, new BigDecimal("850.00")},
                new Object[]{"Villa", "Architectural horizon villa with glass infinity pool & heli-pad access", 4, new BigDecimal("620.00")},
                new Object[]{"Chalet", "Alpine sky chalet with Northern Lights roof & Nordic sauna", 3, new BigDecimal("490.00")},
                new Object[]{"Studio", "Executive modern suite with smart automation & skyline balcony", 2, new BigDecimal("280.00")},
                new Object[]{"Bungalow", "Waterfront lagoon bungalow with glass floor & private yacht dock", 2, new BigDecimal("540.00")}
            );
            for (Object[] def : typeDefs) {
                String name = (String) def[0];
                RoomType rt = roomTypeRepository.findByTypeName(name)
                        .orElseGet(() -> roomTypeRepository.save(new RoomType(name, (String) def[1], (Integer) def[2], (BigDecimal) def[3])));
                types.put(name, rt);
            }

            // 2. Seed Rooms if empty, or enrich existing rooms with roomNumber / roomTypeEntity / floorNumber
            if (roomRepository.count() == 0) {
                createRoom(roomRepository, "The Celestial Penthouse", types.get("Penthouse"), new BigDecimal("850.00"), "101", 10);
                createRoom(roomRepository, "Nebula Horizon Villa", types.get("Villa"), new BigDecimal("620.00"), "102", 2);
                createRoom(roomRepository, "Aurora Sky Chalet", types.get("Chalet"), new BigDecimal("490.00"), "201", 5);
                createRoom(roomRepository, "Astral Balcony Suite", types.get("Studio"), new BigDecimal("280.00"), "202", 3);
                createRoom(roomRepository, "Waterfront Starlight Bungalow", types.get("Bungalow"), new BigDecimal("540.00"), "301", 1);
                createRoom(roomRepository, "Supernova Presidential Estate", types.get("Penthouse"), new BigDecimal("1200.00"), "401", 12);
            } else {
                List<Room> existing = roomRepository.findAll();
                int idx = 1;
                for (Room r : existing) {
                    boolean changed = false;
                    if (r.getRoomNumber() == null) {
                        r.setRoomNumber(String.valueOf(100 + idx));
                        changed = true;
                    }
                    if (r.getFloorNumber() == null) {
                        r.setFloorNumber(idx);
                        changed = true;
                    }
                    if (r.getRoomStatus() == null) {
                        r.setRoomStatus(r.isAvailable() ? "AVAILABLE" : "OCCUPIED");
                        changed = true;
                    }
                    if (r.getRoomTypeEntity() == null && r.getRoomType() != null && types.containsKey(r.getRoomType())) {
                        r.setRoomTypeEntity(types.get(r.getRoomType()));
                        changed = true;
                    }
                    if (changed) roomRepository.save(r);
                    idx++;
                }
            }

            // 3. Seed sample Housekeeping & Maintenance tasks if empty
            List<Room> allRooms = roomRepository.findAll();
            if (!allRooms.isEmpty() && housekeepingTaskRepository.count() == 0) {
                HousekeepingTask hk = new HousekeepingTask();
                hk.setRoom(allRooms.get(0));
                hk.setAssignedStaffId(5L);
                hk.setAssignedStaffName("Elena Morales");
                hk.setTaskStatus("CLEAN");
                hk.setNotes("Morning turndown & sky observatory glass polish completed");
                housekeepingTaskRepository.save(hk);
            }
            if (allRooms.size() > 3 && maintenanceRequestRepository.count() == 0) {
                MaintenanceRequest mr = new MaintenanceRequest();
                mr.setRoom(allRooms.get(3));
                mr.setReportedBy(3L);
                mr.setReportedByName("Clara Beaumont");
                mr.setAssignedTo(8L);
                mr.setAssignedToName("David Vance");
                mr.setDescription("Smart thermostat calibration on skyline balcony");
                mr.setPriority("LOW");
                mr.setMaintenanceStatus("OPEN");
                maintenanceRequestRepository.save(mr);
            }
        };
    }

    private void createRoom(RoomRepository repo, String prop, RoomType rt, BigDecimal rate, String num, int floor) {
        Room r = new Room();
        r.setPropertyName(prop);
        r.setRoomTypeEntity(rt);
        r.setNightlyRate(rate);
        r.setAvailable(true);
        r.setRoomNumber(num);
        r.setFloorNumber(floor);
        r.setRoomStatus("AVAILABLE");
        repo.save(r);
    }
}
