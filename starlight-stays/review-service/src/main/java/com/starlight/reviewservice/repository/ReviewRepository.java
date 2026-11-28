package com.starlight.reviewservice.repository;

import com.starlight.reviewservice.model.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByRoomIdOrderByCreatedAtDesc(Long roomId);
    List<Review> findAllByOrderByCreatedAtDesc();
    boolean existsByBookingIdAndGuestIdAndReviewType(Long bookingId, Long guestId, String reviewType);
}
