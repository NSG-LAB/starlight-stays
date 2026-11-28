package com.starlight.payment_service.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "payments")
public class Payment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_id")
    private Long bookingId;

    private String bookingReference;
    private Double amount;
    private String status;
    private LocalDateTime processedAt;

    @Column(name = "payment_method", length = 64)
    private String paymentMethod = "CARD";

    @Column(name = "transaction_reference", unique = true, length = 120)
    private String transactionReference;

    @Column(name = "refunded_amount")
    private Double refundedAmount = 0.0;

    @Column(name = "refund_reason", length = 255)
    private String refundReason;

    @Column(name = "processed_by", length = 120)
    private String processedBy;

    @Column(name = "verified_server_side", nullable = false)
    private boolean verifiedServerSide = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getBookingId() { return bookingId; }
    public void setBookingId(Long bookingId) { this.bookingId = bookingId; }
    public String getBookingReference() { return bookingReference; }
    public void setBookingReference(String bookingReference) { this.bookingReference = bookingReference; }
    public Double getAmount() { return amount; }
    public void setAmount(Double amount) { this.amount = amount; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getProcessedAt() { return processedAt; }
    public void setProcessedAt(LocalDateTime processedAt) { this.processedAt = processedAt; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getTransactionReference() { return transactionReference; }
    public void setTransactionReference(String transactionReference) { this.transactionReference = transactionReference; }
    public Double getRefundedAmount() { return refundedAmount; }
    public void setRefundedAmount(Double refundedAmount) { this.refundedAmount = refundedAmount; }
    public String getRefundReason() { return refundReason; }
    public void setRefundReason(String refundReason) { this.refundReason = refundReason; }
    public String getProcessedBy() { return processedBy; }
    public void setProcessedBy(String processedBy) { this.processedBy = processedBy; }
    public boolean isVerifiedServerSide() { return verifiedServerSide; }
    public void setVerifiedServerSide(boolean verifiedServerSide) { this.verifiedServerSide = verifiedServerSide; }
}
