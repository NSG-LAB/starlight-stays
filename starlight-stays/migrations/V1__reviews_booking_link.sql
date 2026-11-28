-- Phase 1 Migration: Reviews & Complaints Linkage (starlight_reviews)

ALTER TABLE reviews
    ADD COLUMN IF NOT EXISTS guest_id BIGINT,
    ADD COLUMN IF NOT EXISTS booking_id BIGINT,
    ADD COLUMN IF NOT EXISTS review_type VARCHAR(32) NOT NULL DEFAULT 'REVIEW',
    ADD COLUMN IF NOT EXISTS complaint_status VARCHAR(32);

CREATE UNIQUE INDEX IF NOT EXISTS uq_review_booking_guest
    ON reviews(booking_id, guest_id)
    WHERE booking_id IS NOT NULL AND guest_id IS NOT NULL AND review_type = 'REVIEW';

CREATE INDEX IF NOT EXISTS idx_reviews_booking_id ON reviews(booking_id);
CREATE INDEX IF NOT EXISTS idx_reviews_guest_id ON reviews(guest_id);
