-- Phase 1 Migration: Restaurant Orders & Order Items (starlight_addons)

CREATE TABLE IF NOT EXISTS restaurant_orders (
    order_id BIGSERIAL PRIMARY KEY,
    guest_id BIGINT,
    guest_name VARCHAR(150) NOT NULL,
    room_id BIGINT,
    booking_id BIGINT,
    assigned_staff_id BIGINT,
    assigned_staff_name VARCHAR(120),
    order_status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    notes VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS restaurant_order_items (
    order_item_id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES restaurant_orders(order_id) ON DELETE CASCADE,
    item_name VARCHAR(150) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0)
);

CREATE INDEX IF NOT EXISTS idx_rest_order_status ON restaurant_orders(order_status);
CREATE INDEX IF NOT EXISTS idx_rest_order_room_id ON restaurant_orders(room_id);
CREATE INDEX IF NOT EXISTS idx_rest_order_guest_id ON restaurant_orders(guest_id);
CREATE INDEX IF NOT EXISTS idx_rest_item_order_id ON restaurant_order_items(order_id);
