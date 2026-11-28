package com.starlight.payment_service.controller;

import com.starlight.payment_service.config.RequireRole;
import com.starlight.payment_service.entity.Invoice;
import com.starlight.payment_service.entity.Payment;
import com.starlight.payment_service.repository.InvoiceRepository;
import com.starlight.payment_service.repository.PaymentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class PaymentController {

    private final PaymentRepository paymentRepository;
    private final InvoiceRepository invoiceRepository;

    public PaymentController(PaymentRepository paymentRepository, InvoiceRepository invoiceRepository) {
        this.paymentRepository = paymentRepository;
        this.invoiceRepository = invoiceRepository;
    }

    @GetMapping("/payments")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "ACCOUNTANT"})
    public List<Payment> getAllPayments() {
        return paymentRepository.findByOrderByProcessedAtDesc();
    }

    @GetMapping("/payments/booking/{bookingId}")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST", "ACCOUNTANT", "GUEST"})
    public List<Payment> getPaymentsByBooking(@PathVariable Long bookingId) {
        return paymentRepository.findByBookingIdOrderByProcessedAtDesc(bookingId);
    }

    @PostMapping("/payments/process")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST", "ACCOUNTANT", "GUEST"})
    @Transactional
    public ResponseEntity<?> processPayment(
            @RequestHeader(value = "X-Username", required = false) String actor,
            @RequestBody Map<String, Object> payload) {
        String txRef = String.valueOf(payload.getOrDefault("transactionReference", "TX-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase()));
        if (paymentRepository.existsByTransactionReference(txRef)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Duplicate payment detected for transaction reference: " + txRef));
        }

        Double amount = payload.get("amount") != null ? Double.valueOf(String.valueOf(payload.get("amount"))) : 0.0;
        if (amount <= 0) {
            return ResponseEntity.badRequest().body(Map.of("error", "Payment amount must be positive"));
        }

        Payment p = new Payment();
        if (payload.get("bookingId") != null) {
            Long bId = Long.valueOf(String.valueOf(payload.get("bookingId")));
            p.setBookingId(bId);
            p.setBookingReference("BK-" + bId);
        } else {
            p.setBookingReference(String.valueOf(payload.getOrDefault("bookingReference", "BK-MANUAL")));
        }
        p.setAmount(amount);
        p.setPaymentMethod(String.valueOf(payload.getOrDefault("paymentMethod", "CARD")));
        p.setTransactionReference(txRef);
        p.setStatus("COMPLETED");
        p.setVerifiedServerSide(true);
        p.setProcessedBy(actor != null ? actor : "system");
        p.setProcessedAt(LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(paymentRepository.save(p));
    }

    @PostMapping("/payments/{id}/refund")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "ACCOUNTANT"})
    @Transactional
    public ResponseEntity<?> refundPayment(
            @PathVariable Long id,
            @RequestBody Map<String, Object> payload) {
        Payment p = paymentRepository.findById(id).orElse(null);
        if (p == null) return ResponseEntity.notFound().build();
        if (!"COMPLETED".equalsIgnoreCase(p.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Only COMPLETED payments can be refunded"));
        }
        double refundAmt = payload.get("amount") != null
                ? Double.parseDouble(String.valueOf(payload.get("amount")))
                : (p.getAmount() != null ? p.getAmount() : 0.0);
        p.setRefundedAmount(refundAmt);
        p.setRefundReason(String.valueOf(payload.getOrDefault("reason", "Approved refund")));
        p.setStatus("REFUNDED");
        return ResponseEntity.ok(paymentRepository.save(p));
    }

    @GetMapping("/payments/reports")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "ACCOUNTANT"})
    public Map<String, Object> getFinancialReport() {
        List<Payment> all = paymentRepository.findAll();
        LocalDateTime now = LocalDateTime.now();
        double totalRevenue = 0, daily = 0, weekly = 0, monthly = 0, refunded = 0;
        long completedCount = 0, failedCount = 0;

        for (Payment p : all) {
            double amt = p.getAmount() != null ? p.getAmount() : 0.0;
            if ("COMPLETED".equalsIgnoreCase(p.getStatus())) {
                totalRevenue += amt;
                completedCount++;
                if (p.getProcessedAt() != null) {
                    if (p.getProcessedAt().isAfter(now.minusDays(1))) daily += amt;
                    if (p.getProcessedAt().isAfter(now.minusDays(7))) weekly += amt;
                    if (p.getProcessedAt().isAfter(now.minusDays(30))) monthly += amt;
                }
            } else if ("REFUNDED".equalsIgnoreCase(p.getStatus())) {
                refunded += (p.getRefundedAmount() != null ? p.getRefundedAmount() : amt);
            } else if ("FAILED".equalsIgnoreCase(p.getStatus())) {
                failedCount++;
            }
        }

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("totalRevenue", totalRevenue);
        report.put("dailyRevenue", daily);
        report.put("weeklyRevenue", weekly);
        report.put("monthlyRevenue", monthly);
        report.put("totalRefunded", refunded);
        report.put("completedTransactions", completedCount);
        report.put("failedTransactions", failedCount);
        report.put("totalInvoices", invoiceRepository.count());
        return report;
    }

    @GetMapping("/invoices")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST", "ACCOUNTANT"})
    public List<Invoice> getAllInvoices() {
        return invoiceRepository.findByOrderByIssuedDateDesc();
    }

    @GetMapping("/invoices/booking/{bookingId}")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST", "ACCOUNTANT", "GUEST"})
    public List<Invoice> getInvoicesByBooking(@PathVariable Long bookingId) {
        return invoiceRepository.findByBookingIdOrderByIssuedDateDesc(bookingId);
    }

    @PostMapping("/invoices")
    @RequireRole({"SUPER_ADMIN", "HOTEL_MANAGER", "RECEPTIONIST", "ACCOUNTANT"})
    @Transactional
    public ResponseEntity<Invoice> createInvoice(
            @RequestHeader(value = "X-Username", required = false) String actor,
            @RequestBody Map<String, Object> payload) {
        Invoice inv = new Invoice();
        inv.setBookingId(Long.valueOf(String.valueOf(payload.get("bookingId"))));
        inv.setInvoiceNumber("INV-SL-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        inv.setSubtotalAmount(new BigDecimal(String.valueOf(payload.getOrDefault("subtotalAmount", "450.00"))));
        inv.setTaxAmount(new BigDecimal(String.valueOf(payload.getOrDefault("taxAmount", "54.00"))));
        inv.setDiscountAmount(new BigDecimal(String.valueOf(payload.getOrDefault("discountAmount", "0.00"))));
        inv.setTotalAmount(new BigDecimal(String.valueOf(payload.getOrDefault("totalAmount", "504.00"))));
        inv.setInvoiceStatus("ISSUED");
        inv.setIssuedBy(actor != null ? actor : "system");
        return ResponseEntity.status(HttpStatus.CREATED).body(invoiceRepository.save(inv));
    }
}
