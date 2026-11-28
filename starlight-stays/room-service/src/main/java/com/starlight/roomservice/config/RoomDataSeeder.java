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
            // 1. Seed Indian Room Types
            Map<String, RoomType> types = new java.util.LinkedHashMap<>();
            List<Object[]> typeDefs = List.of(
                    new Object[] { "Single Room", "Cozy solo accommodation with study desk & high-speed Wi-Fi", 1,
                            new BigDecimal("2200.00") },
                    new Object[] { "Double Room", "Comfortable queen-bed room for couples & business travellers", 2,
                            new BigDecimal("3500.00") },
                    new Object[] { "Twin Room", "Two separate single beds ideal for friends & corporate colleagues", 2,
                            new BigDecimal("3600.00") },
                    new Object[] { "Deluxe Room", "Spacious deluxe room with city/garden view & breakfast", 2,
                            new BigDecimal("4800.00") },
                    new Object[] { "Executive Room", "Corporate executive room with lounge access & workspace", 2,
                            new BigDecimal("6200.00") },
                    new Object[] { "Premium Room", "Elevated premium room with balcony & luxury bath amenities", 3,
                            new BigDecimal("7800.00") },
                    new Object[] { "Family Room", "Interconnected spacious family room for 4 guests", 4,
                            new BigDecimal("8500.00") },
                    new Object[] { "Suite", "Separate living & dining suite with curated Indian hospitality", 4,
                            new BigDecimal("11500.00") },
                    new Object[] { "Presidential Suite", "Flagship royal suite with private terrace & butler service",
                            4, new BigDecimal("18500.00") });
            for (Object[] def : typeDefs) {
                String name = (String) def[0];
                RoomType rt = roomTypeRepository.findByTypeName(name)
                        .orElseGet(() -> roomTypeRepository
                                .save(new RoomType(name, (String) def[1], (Integer) def[2], (BigDecimal) def[3])));
                types.put(name, rt);
            }

            // 2. Seed or Upgrade First 6 Rooms to Indian Demonstration Properties
            // (preserving IDs 1-6)
            List<Object[]> indiaCore = List.of(
                    new Object[] { "Starlight Banjara Crest (Demo)", "Suite", "11500.00", "101", 8, "Hyderabad",
                            "Telangana", "Road No. 12, Banjara Hills", "500034", "Luxury Hotels", 5,
                            "Free Wi-Fi,Free Breakfast,Air Conditioning,Parking,Swimming Pool,Restaurant,Airport Transfer",
                            4.9 },
                    new Object[] { "Starlight Calangute Cove (Demo)", "Premium Room", "7800.00", "102", 2, "Goa", "Goa",
                            "Calangute Beach Road, North Goa", "403516", "Beach Resorts", 5,
                            "Free Wi-Fi,Free Breakfast,Air Conditioning,Swimming Pool,Restaurant,Family-Friendly",
                            4.8 },
                    new Object[] { "Starlight Amer Haveli (Demo)", "Deluxe Room", "6500.00", "201", 3, "Jaipur",
                            "Rajasthan", "Amer Fort Road, Pink City", "302002", "Heritage Hotels", 5,
                            "Free Wi-Fi,Free Breakfast,Air Conditioning,Parking,Restaurant,Family-Friendly", 4.9 },
                    new Object[] { "Starlight HITEC Executive (Demo)", "Executive Room", "4200.00", "202", 5,
                            "Hyderabad", "Telangana", "Madhapur, HITEC City", "500081", "Business Hotels", 4,
                            "Free Wi-Fi,Free Breakfast,Air Conditioning,Parking,Airport Transfer", 4.6 },
                    new Object[] { "Starlight RK Beach Retreat (Demo)", "Family Room", "5400.00", "301", 4,
                            "Visakhapatnam", "Andhra Pradesh", "Beach Road, Pandurangapuram", "530003", "Resorts", 4,
                            "Free Wi-Fi,Free Breakfast,Air Conditioning,Parking,Swimming Pool,Restaurant,Family-Friendly",
                            4.7 },
                    new Object[] { "Starlight Taj Mahal Palace Wing (Demo)", "Presidential Suite", "18500.00", "401",
                            10, "Mumbai", "Maharashtra", "Apollo Bunder, Colaba", "400001", "Luxury Hotels", 5,
                            "Free Wi-Fi,Free Breakfast,Air Conditioning,Parking,Swimming Pool,Restaurant,Airport Transfer,Family-Friendly",
                            5.0 });

            List<Room> existing = roomRepository.findAll().stream()
                    .sorted(java.util.Comparator.comparing(Room::getId))
                    .toList();
            if (existing.isEmpty()) {
                for (Object[] row : indiaCore) {
                    saveIndiaRoom(roomRepository, types, row);
                }
            } else {
                for (int i = 0; i < Math.min(existing.size(), indiaCore.size()); i++) {
                    Room r = existing.get(i);
                    if (r.getPinCode() == null || !r.getPropertyName().contains("(Demo)")) {
                        applyIndiaRow(r, types, indiaCore.get(i));
                        roomRepository.save(r);
                    }
                }
            }

            // 3. Seed Additional Indian Destinations (if < 12 properties)
            if (roomRepository.count() < 12) {
                List<Object[]> extraIndia = List.of(
                        new Object[] { "Starlight Benz Circle Inn (Demo)", "Double Room", "2400.00", "105", 2,
                                "Vijayawada", "Andhra Pradesh", "MG Road, Benz Circle", "520010", "Budget Hotels", 3,
                                "Free Wi-Fi,Air Conditioning,Parking,Family-Friendly", 4.4 },
                        new Object[] { "Starlight Indiranagar Boutique (Demo)", "Deluxe Room", "5200.00", "205", 4,
                                "Bengaluru", "Karnataka", "100 Feet Road, Indiranagar", "560038", "Boutique Hotels", 4,
                                "Free Wi-Fi,Free Breakfast,Air Conditioning,Restaurant,Pet-Friendly", 4.7 },
                        new Object[] { "Starlight Marina Breeze (Demo)", "Twin Room", "3800.00", "305", 3, "Chennai",
                                "Tamil Nadu", "Mylapore, Near Marina Beach", "600004", "Standard Hotels", 4,
                                "Free Wi-Fi,Free Breakfast,Air Conditioning,Parking,Restaurant", 4.5 },
                        new Object[] { "Starlight Connaught Residency (Demo)", "Executive Room", "6100.00", "405", 6,
                                "Delhi", "Delhi NCR", "Connaught Place, Outer Circle", "110001", "Business Hotels", 4,
                                "Free Wi-Fi,Free Breakfast,Air Conditioning,Parking,Restaurant,Airport Transfer", 4.6 },
                        new Object[] { "Starlight Fort Kochi Homestay (Demo)", "Double Room", "3200.00", "108", 1,
                                "Kochi", "Kerala", "Princess Street, Fort Kochi", "682001", "Homestays", 4,
                                "Free Wi-Fi,Free Breakfast,Air Conditioning,Family-Friendly,Pet-Friendly", 4.8 },
                        new Object[] { "Starlight Cedar Mist Manali (Demo)", "Family Room", "4900.00", "208", 2,
                                "Manali", "Himachal Pradesh", "Old Manali Circuit Road", "175131",
                                "Hill Station Resorts", 4,
                                "Free Wi-Fi,Free Breakfast,Parking,Restaurant,Family-Friendly,Pet-Friendly", 4.7 },
                        new Object[] { "Starlight Dashashwamedh Heritage (Demo)", "Single Room", "2600.00", "109", 2,
                                "Varanasi", "Uttar Pradesh", "Dashashwamedh Ghat Road", "221001", "Heritage Hotels", 3,
                                "Free Wi-Fi,Air Conditioning,Restaurant,Family-Friendly", 4.5 });
                for (Object[] row : extraIndia) {
                    if (roomRepository.findByRoomNumber((String) row[3]).isEmpty()) {
                        saveIndiaRoom(roomRepository, types, row);
                    }
                }
            }

            List<Room> allRooms = roomRepository.findAll();
            if (!allRooms.isEmpty() && housekeepingTaskRepository.count() == 0) {
                HousekeepingTask hk = new HousekeepingTask();
                hk.setRoom(allRooms.get(0));
                hk.setAssignedStaffId(5L);
                hk.setAssignedStaffName("Elena Morales");
                hk.setTaskStatus("CLEAN");
                hk.setNotes("Morning turndown & suite sanitization completed");
                housekeepingTaskRepository.save(hk);
            }
            if (allRooms.size() > 3 && maintenanceRequestRepository.count() == 0) {
                MaintenanceRequest mr = new MaintenanceRequest();
                mr.setRoom(allRooms.get(3));
                mr.setReportedBy(3L);
                mr.setReportedByName("Clara Beaumont");
                mr.setAssignedTo(8L);
                mr.setAssignedToName("David Vance");
                mr.setDescription("AC thermostat calibration in HITEC Executive suite");
                mr.setPriority("LOW");
                mr.setMaintenanceStatus("OPEN");
                maintenanceRequestRepository.save(mr);
            }
        };
    }

    private void saveIndiaRoom(RoomRepository repo, Map<String, RoomType> types, Object[] row) {
        Room r = new Room();
        applyIndiaRow(r, types, row);
        r.setAvailable(true);
        r.setRoomStatus("AVAILABLE");
        repo.save(r);
    }

    private void applyIndiaRow(Room r, Map<String, RoomType> types, Object[] row) {
        r.setPropertyName((String) row[0]);
        String rtName = (String) row[1];
        if (types.containsKey(rtName)) {
            r.setRoomTypeEntity(types.get(rtName));
        } else {
            r.setRoomType(rtName);
        }
        r.setNightlyRate(new BigDecimal((String) row[2]));
        if (r.getRoomNumber() == null)
            r.setRoomNumber((String) row[3]);
        r.setFloorNumber((Integer) row[4]);
        r.setCity((String) row[5]);
        r.setState((String) row[6]);
        r.setAddress((String) row[7]);
        r.setPinCode((String) row[8]);
        r.setHotelCategory((String) row[9]);
        r.setStarRating((Integer) row[10]);
        r.setAmenities((String) row[11]);
        r.setGuestRating((Double) row[12]);
        r.setDemoData(true);
    }
}
