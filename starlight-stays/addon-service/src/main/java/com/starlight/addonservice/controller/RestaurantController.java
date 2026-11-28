package com.starlight.addonservice.controller;

import com.starlight.addonservice.config.RequireRole;
import com.starlight.addonservice.model.RestaurantOrder;
import com.starlight.addonservice.model.RestaurantOrderItem;
import com.starlight.addonservice.repository.RestaurantOrderRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;

@SuppressWarnings("null")
@RestController
@RequestMapping("/api/restaurant")
public class RestaurantController {

    private static final Set<String> VALID_STATUSES = Set.of("PENDING", "PREPARING", "READY", "SERVED", "CANCELLED");

    private final RestaurantOrderRepository orderRepository;

    public RestaurantController(RestaurantOrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @GetMapping("/orders")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST", "RESTAURANT_STAFF", "ACCOUNTANT"})
    public List<RestaurantOrder> getAllOrders(@RequestParam(required = false) String status) {
        if (status != null && !status.isBlank()) {
            return orderRepository.findByOrderStatusOrderByCreatedAtDesc(status.toUpperCase());
        }
        return orderRepository.findByOrderByCreatedAtDesc();
    }

    @PostMapping("/orders")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST", "RESTAURANT_STAFF", "GUEST"})
    @Transactional
    public ResponseEntity<?> createOrder(
            @RequestHeader(value = "X-User-Id", required = false) Long userId,
            @RequestHeader(value = "X-Username", required = false) String username,
            @RequestBody Map<String, Object> payload) {
        RestaurantOrder order = new RestaurantOrder();
        order.setGuestId(payload.get("guestId") != null ? Long.valueOf(String.valueOf(payload.get("guestId"))) : userId);
        order.setGuestName(String.valueOf(payload.getOrDefault("guestName", username != null ? username : "Guest")));
        if (payload.get("roomId") != null && !String.valueOf(payload.get("roomId")).isBlank()) {
            order.setRoomId(Long.valueOf(String.valueOf(payload.get("roomId"))));
        }
        if (payload.get("bookingId") != null && !String.valueOf(payload.get("bookingId")).isBlank()) {
            order.setBookingId(Long.valueOf(String.valueOf(payload.get("bookingId"))));
        }
        order.setNotes(String.valueOf(payload.getOrDefault("notes", "")));
        order.setOrderStatus("PENDING");

        BigDecimal total = BigDecimal.ZERO;
        if (payload.get("items") instanceof List<?> rawItems) {
            for (Object obj : rawItems) {
                if (obj instanceof Map<?, ?> m) {
                    RestaurantOrderItem item = new RestaurantOrderItem();
                    item.setOrder(order);
                    item.setItemName(String.valueOf(m.get("itemName")));
                    int qty = m.get("quantity") != null ? Integer.parseInt(String.valueOf(m.get("quantity"))) : 1;
                    BigDecimal price = m.get("unitPrice") != null ? new BigDecimal(String.valueOf(m.get("unitPrice"))) : new BigDecimal("45.00");
                    item.setQuantity(qty);
                    item.setUnitPrice(price);
                    order.getItems().add(item);
                    total = total.add(price.multiply(BigDecimal.valueOf(qty)));
                }
            }
        }
        if (total.compareTo(BigDecimal.ZERO) == 0 && payload.get("totalAmount") != null) {
            total = new BigDecimal(String.valueOf(payload.get("totalAmount")));
        }
        order.setTotalAmount(total);
        return ResponseEntity.status(HttpStatus.CREATED).body(orderRepository.save(order));
    }

    @PutMapping("/orders/{id}/status")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RESTAURANT_STAFF"})
    @Transactional
    public ResponseEntity<?> updateOrderStatus(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        RestaurantOrder order = orderRepository.findById(id).orElse(null);
        if (order == null) return ResponseEntity.notFound().build();

        // Business Rule: Prevent unauthorized modification of completed orders
        if ("SERVED".equalsIgnoreCase(order.getOrderStatus()) || "CANCELLED".equalsIgnoreCase(order.getOrderStatus())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Completed or cancelled orders cannot be modified"));
        }

        String status = payload.getOrDefault("orderStatus", "PREPARING").toUpperCase();
        if (!VALID_STATUSES.contains(status)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid order status: " + status));
        }
        order.setOrderStatus(status);
        return ResponseEntity.ok(orderRepository.save(order));
    }
}
