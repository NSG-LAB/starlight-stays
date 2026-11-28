-- Phase 2 Migration: India-Oriented Hospitality Fields (starlight_rooms)

ALTER TABLE room
    ADD COLUMN IF NOT EXISTS city VARCHAR(100) DEFAULT 'Hyderabad',
    ADD COLUMN IF NOT EXISTS state VARCHAR(100) DEFAULT 'Telangana',
    ADD COLUMN IF NOT EXISTS address VARCHAR(255),
    ADD COLUMN IF NOT EXISTS pin_code VARCHAR(12),
    ADD COLUMN IF NOT EXISTS hotel_category VARCHAR(64) DEFAULT 'Luxury Hotels',
    ADD COLUMN IF NOT EXISTS star_rating INTEGER DEFAULT 5,
    ADD COLUMN IF NOT EXISTS amenities VARCHAR(500) DEFAULT 'Free Wi-Fi,Air Conditioning,Restaurant,Parking',
    ADD COLUMN IF NOT EXISTS guest_rating NUMERIC(3, 1) DEFAULT 4.8,
    ADD COLUMN IF NOT EXISTS is_demo_data BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_room_city ON room(city);
CREATE INDEX IF NOT EXISTS idx_room_category ON room(hotel_category);
