package com.starlight.bookingservice.controller;

import com.starlight.bookingservice.client.RoomClient;
import com.starlight.bookingservice.config.RequireRole;
import com.starlight.bookingservice.dto.RoomDto;
import com.starlight.bookingservice.model.Booking;
import com.starlight.bookingservice.repository.BookingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@SuppressWarnings("null")
@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private static final Logger log = LoggerFactory.getLogger(BookingController.class);

    private final BookingRepository bookingRepository;
    private final RoomClient roomClient;
    private final RestTemplate restTemplate;

    @Autowired(required = false)
    private RabbitTemplate rabbitTemplate;

    public BookingController(BookingRepository bookingRepository, RoomClient roomClient, RestTemplate restTemplate) {
        this.bookingRepository = bookingRepository;
        this.roomClient = roomClient;
        this.restTemplate = restTemplate;
    }

    @GetMapping
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST", "ACCOUNTANT"})
    public ResponseEntity<List<Booking>> getAllBookings(@RequestParam(required = false) String status) {
        if (status != null && !status.isBlank()) {
            return ResponseEntity.ok(bookingRepository.findByStatusAndDeletedAtIsNullOrderByCheckInDateAsc(status.toUpperCase()));
        }
        return ResponseEntity.ok(bookingRepository.findByDeletedAtIsNullOrderByIdDesc());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getBookingById(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-User-Id", required = false) Long userId,
            @RequestHeader(value = "X-Username", required = false) String username) {
        Booking booking = bookingRepository.findById(id).orElse(null);
        if (booking == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).build();

        if ("GUEST".equalsIgnoreCase(role)) {
            boolean owns = (userId != null && userId.equals(booking.getGuestId())) ||
                    (username != null && booking.getGuestName() != null && booking.getGuestName().toLowerCase().contains(username.toLowerCase()));
            if (!owns) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access denied to another guest's booking"));
            }
        }
        return ResponseEntity.ok(booking);
    }

    @PostMapping({"", "/create"})
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public synchronized ResponseEntity<?> createBooking(
            @RequestHeader(value = "X-User-Id", required = false) Long userId,
            @RequestHeader(value = "X-Username", required = false) String username,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestBody Booking booking) {
        log.info("Incoming booking request for room #{} by guest '{}'", booking.getRoomId(), booking.getGuestName());

        if (booking.getCheckInDate() == null || booking.getCheckOutDate() == null ||
                !booking.getCheckOutDate().isAfter(booking.getCheckInDate())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Check-out date must be later than check-in date."));
        }

        // 1. Verify Room existence & availability
        RoomDto room = null;
        try {
            room = roomClient.getRoomById(booking.getRoomId());
        } catch (Exception e) {
            log.warn("Room service lookup error for room #{}: {}", booking.getRoomId(), e.getMessage());
        }

        if (room == null || !room.isAvailable()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Room does not exist or is currently unavailable.");
        }

        // 2. Prevent Double Booking
        if (bookingRepository.existsOverlappingBooking(booking.getRoomId(), booking.getCheckInDate(), booking.getCheckOutDate())) {
            log.warn("Double booking conflict detected for room #{} between {} and {}",
                    booking.getRoomId(), booking.getCheckInDate(), booking.getCheckOutDate());
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Room is unavailable for selected dates.");
        }

        // 3. Calculate Room Charges, Taxes (12%) & Discounts
        long nights = Math.max(1, ChronoUnit.DAYS.between(booking.getCheckInDate(), booking.getCheckOutDate()));
        BigDecimal rate = room.getNightlyRate() != null ? BigDecimal.valueOf(room.getNightlyRate()) : new BigDecimal("450.00");
        BigDecimal subtotal = rate.multiply(BigDecimal.valueOf(nights));
        BigDecimal discount = booking.getDiscountAmount() != null ? booking.getDiscountAmount() : BigDecimal.ZERO;
        BigDecimal taxable = subtotal.subtract(discount).max(BigDecimal.ZERO);
        BigDecimal tax = taxable.multiply(new BigDecimal("0.12")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = taxable.add(tax).setScale(2, RoundingMode.HALF_UP);

        if (booking.getGuestId() == null && userId != null && "GUEST".equalsIgnoreCase(role)) {
            booking.setGuestId(userId);
        }
        if ((booking.getGuestName() == null || booking.getGuestName().isBlank()) && username != null) {
            booking.setGuestName(username);
        }
        if (booking.getGuestCount() == null || booking.getGuestCount() < 1) {
            booking.setGuestCount(1);
        }
        booking.setDiscountAmount(discount);
        booking.setTaxAmount(tax);
        booking.setTotalAmount(total);
        booking.setStatus("CONFIRMED");
        Booking savedBooking = bookingRepository.save(booking);
        log.info("Booking #{} confirmed (total ${}).", savedBooking.getId(), total);

        // 4. Trigger Transactional Saga: Publish AMQP Event to RabbitMQ
        if (rabbitTemplate != null) {
            try {
                boolean simulateFailure = (savedBooking.getGuestName() != null &&
                        (savedBooking.getGuestName().toUpperCase().contains("DECLINE") ||
                         savedBooking.getGuestName().toUpperCase().contains("FAIL")));

                String eventMessage = String.format(
                        "{\"bookingId\":%d,\"roomId\":%d,\"guestName\":\"%s\",\"guestCount\":%d,\"amount\":%s,\"simulatePaymentFailure\":%b}",
                        savedBooking.getId(),
                        savedBooking.getRoomId(),
                        savedBooking.getGuestName() != null ? savedBooking.getGuestName().replace("\"", "\\\"") : "Guest",
                        savedBooking.getGuestCount(),
                        total.toPlainString(),
                        simulateFailure
                );
                rabbitTemplate.convertAndSend("booking-events", eventMessage);
                rabbitTemplate.convertAndSend("notification-booking-events", eventMessage);
            } catch (Exception e) {
                log.error("RabbitMQ event dispatch failed: {}.", e.getMessage());
            }
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(savedBooking);
    }

    @GetMapping("/unavailable-rooms")
    public List<Long> getUnavailableRoomIds(
            @RequestParam String checkIn,
            @RequestParam String checkOut) {
        LocalDate inDate = LocalDate.parse(checkIn);
        LocalDate outDate = LocalDate.parse(checkOut);
        if (!outDate.isAfter(inDate)) {
            return List.of();
        }
        return bookingRepository.findOverlappingRoomIds(inDate, outDate);
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> updateBookingDetails(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-User-Id", required = false) Long userId,
            @RequestHeader(value = "X-Username", required = false) String username,
            @RequestBody Map<String, Object> updates) {
        Booking booking = bookingRepository.findById(id).orElse(null);
        if (booking == null) return ResponseEntity.notFound().build();
        if ("GUEST".equalsIgnoreCase(role)) {
            boolean owns = (userId != null && userId.equals(booking.getGuestId())) ||
                    (username != null && booking.getGuestName() != null && booking.getGuestName().toLowerCase().contains(username.toLowerCase()));
            if (!owns) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access denied"));
        }
        if (updates.containsKey("specialRequests")) booking.setSpecialRequests(String.valueOf(updates.get("specialRequests")));
        if (updates.containsKey("guestCount")) booking.setGuestCount(Integer.valueOf(String.valueOf(updates.get("guestCount"))));
        return ResponseEntity.ok(bookingRepository.save(booking));
    }

    @GetMapping("/user/{guestName}")
    public ResponseEntity<?> getBookingsByGuest(
            @PathVariable String guestName,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Username", required = false) String username,
            @RequestHeader(value = "X-User-Id", required = false) Long userId) {
        if ("GUEST".equalsIgnoreCase(role)) {
            boolean isOwnId = guestName.matches("\\d+") && userId != null && Long.parseLong(guestName) == userId;
            if (!isOwnId && ("all".equalsIgnoreCase(guestName) ||
                    (username != null && !guestName.equalsIgnoreCase(username)))) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Guests can only view their own bookings"));
            }
            if (userId != null) {
                List<Booking> byId = bookingRepository.findByGuestIdOrderByIdDesc(userId);
                if (!byId.isEmpty()) return ResponseEntity.ok(byId);
            }
            return ResponseEntity.ok(bookingRepository.findByGuestNameContainingIgnoreCase(username != null ? username : guestName));
        }

        if (guestName.matches("\\d+")) {
            return ResponseEntity.ok(bookingRepository.findByGuestIdOrderByIdDesc(Long.parseLong(guestName)));
        }
        if ("all".equalsIgnoreCase(guestName) || "admin".equalsIgnoreCase(guestName)) {
            return ResponseEntity.ok(bookingRepository.findByDeletedAtIsNullOrderByIdDesc());
        }
        return ResponseEntity.ok(bookingRepository.findByGuestNameContainingIgnoreCase(guestName));
    }

    /**
     * Staff Check-In Workflow:
     * CONFIRMED BOOKING -> VERIFY GUEST -> ASSIGN ROOM -> CHECK-IN -> UPDATE ROOM STATUS (OCCUPIED)
     */
    @PutMapping("/{id}/checkin")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST"})
    @Transactional
    public ResponseEntity<?> checkIn(
            @PathVariable Long id,
            @RequestHeader(value = "X-Username", required = false) String staffName,
            @RequestBody(required = false) Map<String, Object> payload) {
        Booking booking = bookingRepository.findById(id).orElse(null);
        if (booking == null) return ResponseEntity.notFound().build();
        if (!"CONFIRMED".equalsIgnoreCase(booking.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Only CONFIRMED bookings can be checked in. Current status: " + booking.getStatus()));
        }

        if (payload != null && payload.get("roomId") != null) {
            Long newRoomId = Long.valueOf(String.valueOf(payload.get("roomId")));
            if (!newRoomId.equals(booking.getRoomId())) {
                if (bookingRepository.existsOverlappingBooking(newRoomId, booking.getCheckInDate(), booking.getCheckOutDate())) {
                    return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Target room is already allocated for these dates."));
                }
                booking.setRoomId(newRoomId);
            }
        }

        booking.setStatus("CHECKED_IN");
        booking.setCheckedInAt(LocalDateTime.now());
        booking.setCheckedInBy(staffName != null ? staffName : "receptionist");
        Booking saved = bookingRepository.save(booking);

        roomClient.updateRoomStatus(saved.getRoomId(), "OCCUPIED", false);
        return ResponseEntity.ok(saved);
    }

    /**
     * Staff Check-Out Workflow:
     * CHECKED_IN -> VERIFY PAYMENTS -> GENERATE INVOICE -> CHECK-OUT -> MARK ROOM DIRTY & ASSIGN HOUSEKEEPING
     */
    @PutMapping("/{id}/checkout")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST"})
    @Transactional
    public ResponseEntity<?> checkOut(
            @PathVariable Long id,
            @RequestHeader(value = "X-Username", required = false) String staffName,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestBody(required = false) Map<String, Object> payload) {
        Booking booking = bookingRepository.findById(id).orElse(null);
        if (booking == null) return ResponseEntity.notFound().build();
        if (!"CHECKED_IN".equalsIgnoreCase(booking.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Only CHECKED_IN bookings can be checked out. Current status: " + booking.getStatus()));
        }

        boolean overrideUnpaid = payload != null && Boolean.parseBoolean(String.valueOf(payload.getOrDefault("overrideUnpaid", false)));
        if (overrideUnpaid && !"SUPER_ADMIN".equalsIgnoreCase(role) && !"HOTEL_MANAGER".equalsIgnoreCase(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Only SUPER_ADMIN or HOTEL_MANAGER can override unpaid balance checkout"));
        }

        // Generate final invoice in payment-service
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("X-User-Role", role != null ? role : "RECEPTIONIST");
            headers.set("X-Username", staffName != null ? staffName : "receptionist");
            BigDecimal total = booking.getTotalAmount() != null ? booking.getTotalAmount() : new BigDecimal("500.00");
            BigDecimal tax = booking.getTaxAmount() != null ? booking.getTaxAmount() : BigDecimal.ZERO;
            BigDecimal discount = booking.getDiscountAmount() != null ? booking.getDiscountAmount() : BigDecimal.ZERO;
            HttpEntity<Map<String, Object>> req = new HttpEntity<>(Map.of(
                    "bookingId", booking.getId(),
                    "subtotalAmount", total.subtract(tax),
                    "taxAmount", tax,
                    "discountAmount", discount,
                    "totalAmount", total
            ), headers);
            restTemplate.postForEntity("http://PAYMENT-SERVICE/api/invoices", req, String.class);
        } catch (Exception e) {
            log.warn("Invoice generation call failed for booking #{}: {}", id, e.getMessage());
        }

        booking.setStatus("CHECKED_OUT");
        booking.setCheckedOutAt(LocalDateTime.now());
        booking.setCheckedOutBy(staffName != null ? staffName : "receptionist");
        Booking saved = bookingRepository.save(booking);

        // Send room to housekeeping
        roomClient.updateRoomStatus(saved.getRoomId(), "DIRTY", false);
        roomClient.createHousekeepingTask(saved.getRoomId(), "Post-checkout turnover for Booking #" + saved.getId());
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}/cancel")
    @Transactional
    public ResponseEntity<?> cancelBooking(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-User-Id", required = false) Long userId,
            @RequestHeader(value = "X-Username", required = false) String username) {
        return bookingRepository.findById(id).map(booking -> {
            if ("GUEST".equalsIgnoreCase(role)) {
                boolean owns = (userId != null && userId.equals(booking.getGuestId())) ||
                        (username != null && booking.getGuestName() != null && booking.getGuestName().toLowerCase().contains(username.toLowerCase()));
                if (!owns) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Cannot cancel another guest's reservation.");
                }
            }
            booking.setStatus("CANCELLED");
            bookingRepository.save(booking);
            log.info("Booking #{} marked as CANCELLED.", id);
            return ResponseEntity.ok("Booking #" + id + " cancelled successfully.");
        }).orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).body("Booking not found"));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> deleteBooking(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-User-Id", required = false) Long userId,
            @RequestHeader(value = "X-Username", required = false) String username) {
        return cancelBooking(id, role, userId, username);
    }
}
