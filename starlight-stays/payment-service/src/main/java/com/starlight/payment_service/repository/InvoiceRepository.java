package com.starlight.payment_service.repository;

import com.starlight.payment_service.entity.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    List<Invoice> findByBookingIdOrderByIssuedDateDesc(Long bookingId);
    List<Invoice> findByOrderByIssuedDateDesc();
}
