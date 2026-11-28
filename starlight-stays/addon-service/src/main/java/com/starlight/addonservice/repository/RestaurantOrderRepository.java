package com.starlight.addonservice.repository;

import com.starlight.addonservice.model.RestaurantOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RestaurantOrderRepository extends JpaRepository<RestaurantOrder, Long> {
    List<RestaurantOrder> findByOrderByCreatedAtDesc();
    List<RestaurantOrder> findByOrderStatusOrderByCreatedAtDesc(String orderStatus);
    List<RestaurantOrder> findByGuestIdOrderByCreatedAtDesc(Long guestId);
}
