-- Phase 1 Migration: Bookings Check-In, Check-Out & Financial Fields (starlight_bookings)

ALTER TABLE booking
    ADD COLUMN IF NOT EXISTS guest_id BIGINT,
    ADD COLUMN IF NOT EXISTS total_amount NUMERIC(12, 2),
    ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(12, 2),
    ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(12, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS checked_in_by VARCHAR(120),
    ADD COLUMN IF NOT EXISTS checked_out_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS checked_out_by VARCHAR(120),
    ADD COLUMN IF NOT EXISTS special_requests VARCHAR(500),
    ADD COLUMN IF NOT EXISTS cancellation_reason VARCHAR(255),
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_booking_guest_id ON booking(guest_id);
CREATE INDEX IF NOT EXISTS idx_booking_room_dates ON booking(room_id, check_in_date, check_out_date);
CREATE INDEX IF NOT EXISTS idx_booking_status ON booking(status);
