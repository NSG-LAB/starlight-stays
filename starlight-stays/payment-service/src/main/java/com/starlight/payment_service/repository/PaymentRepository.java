package com.starlight.payment_service.repository;

import com.starlight.payment_service.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    boolean existsByTransactionReference(String transactionReference);
    List<Payment> findByBookingIdOrderByProcessedAtDesc(Long bookingId);
    List<Payment> findByOrderByProcessedAtDesc();
}
