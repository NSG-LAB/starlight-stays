-- Phase 1 Migration: Room Types, Rooms, Housekeeping Tasks & Maintenance Requests (starlight_rooms)

CREATE TABLE IF NOT EXISTS room_types (
    room_type_id BIGSERIAL PRIMARY KEY,
    type_name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(500),
    capacity INTEGER NOT NULL DEFAULT 2,
    base_price NUMERIC(12, 2) NOT NULL
);

ALTER TABLE room
    ADD COLUMN IF NOT EXISTS room_number VARCHAR(32),
    ADD COLUMN IF NOT EXISTS room_type_id BIGINT REFERENCES room_types(room_type_id),
    ADD COLUMN IF NOT EXISTS room_status VARCHAR(32) NOT NULL DEFAULT 'AVAILABLE',
    ADD COLUMN IF NOT EXISTS floor_number INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

CREATE UNIQUE INDEX IF NOT EXISTS uq_room_number ON room(room_number) WHERE room_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_room_status ON room(room_status);
CREATE INDEX IF NOT EXISTS idx_room_type_id ON room(room_type_id);

CREATE TABLE IF NOT EXISTS housekeeping_tasks (
    task_id BIGSERIAL PRIMARY KEY,
    room_id BIGINT NOT NULL REFERENCES room(id) ON DELETE RESTRICT,
    assigned_staff_id BIGINT,
    assigned_staff_name VARCHAR(120),
    task_status VARCHAR(32) NOT NULL DEFAULT 'DIRTY',
    notes VARCHAR(500),
    assigned_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_date TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_hk_room_id ON housekeeping_tasks(room_id);
CREATE INDEX IF NOT EXISTS idx_hk_staff_id ON housekeeping_tasks(assigned_staff_id);
CREATE INDEX IF NOT EXISTS idx_hk_status ON housekeeping_tasks(task_status);

CREATE TABLE IF NOT EXISTS maintenance_requests (
    request_id BIGSERIAL PRIMARY KEY,
    room_id BIGINT NOT NULL REFERENCES room(id) ON DELETE RESTRICT,
    reported_by BIGINT,
    reported_by_name VARCHAR(120),
    assigned_to BIGINT,
    assigned_to_name VARCHAR(120),
    description VARCHAR(1000) NOT NULL,
    priority VARCHAR(32) NOT NULL DEFAULT 'MEDIUM',
    maintenance_status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    repair_notes VARCHAR(1000),
    expense_amount NUMERIC(12, 2) DEFAULT 0.00,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_maint_room_id ON maintenance_requests(room_id);
CREATE INDEX IF NOT EXISTS idx_maint_assigned_to ON maintenance_requests(assigned_to);
CREATE INDEX IF NOT EXISTS idx_maint_status ON maintenance_requests(maintenance_status);
