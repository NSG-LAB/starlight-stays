-- Phase 1 Migration: Payments Verification & Invoices (starlight_payments)

ALTER TABLE payments
    ADD COLUMN IF NOT EXISTS booking_id BIGINT,
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(64) DEFAULT 'CARD',
    ADD COLUMN IF NOT EXISTS transaction_reference VARCHAR(120),
    ADD COLUMN IF NOT EXISTS refunded_amount DOUBLE PRECISION DEFAULT 0.0,
    ADD COLUMN IF NOT EXISTS refund_reason VARCHAR(255),
    ADD COLUMN IF NOT EXISTS processed_by VARCHAR(120),
    ADD COLUMN IF NOT EXISTS verified_server_side BOOLEAN NOT NULL DEFAULT TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_tx_ref ON payments(transaction_reference) WHERE transaction_reference IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

CREATE TABLE IF NOT EXISTS invoices (
    invoice_id BIGSERIAL PRIMARY KEY,
    booking_id BIGINT NOT NULL,
    invoice_number VARCHAR(64) NOT NULL UNIQUE,
    subtotal_amount NUMERIC(12, 2) NOT NULL,
    tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(12, 2) NOT NULL,
    invoice_status VARCHAR(32) NOT NULL DEFAULT 'ISSUED',
    issued_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    issued_by VARCHAR(120)
);

CREATE INDEX IF NOT EXISTS idx_invoices_booking_id ON invoices(booking_id);
