
-- =========================================================
-- 004 - Attendance Management
-- =========================================================

-- ---------------------------------------------------------
-- 1. Attendance Punches
-- ---------------------------------------------------------

CREATE TABLE attendance_punches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID NOT NULL
        REFERENCES employees(id) ON DELETE RESTRICT,

    punched_by_user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    punch_type VARCHAR(10) NOT NULL
        CHECK (punch_type IN ('IN', 'OUT')),

    punch_source VARCHAR(10) NOT NULL DEFAULT 'WEB'
        CHECK (punch_source = 'WEB'),

    idempotency_key UUID NOT NULL,

    punched_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT uq_attendance_employee_idempotency
        UNIQUE (employee_id, idempotency_key)
);

-- ---------------------------------------------------------
-- 2. Indexes
-- ---------------------------------------------------------

CREATE INDEX idx_attendance_punches_employee_time
    ON attendance_punches (employee_id, punched_at DESC);

CREATE INDEX idx_attendance_punches_time
    ON attendance_punches (punched_at DESC);

CREATE INDEX idx_attendance_punches_employee_type_time
    ON attendance_punches (employee_id, punch_type, punched_at DESC);

-- ---------------------------------------------------------
-- 3. Validate actor and enforce server timestamps
-- ---------------------------------------------------------

CREATE OR REPLACE FUNCTION validate_attendance_punch()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_employee_id UUID;
    v_account_status VARCHAR(20);
BEGIN
    SELECT employee_id, account_status
    INTO v_employee_id, v_account_status
    FROM users
    WHERE id = NEW.punched_by_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid attendance user';
    END IF;

    IF v_employee_id IS DISTINCT FROM NEW.employee_id THEN
        RAISE EXCEPTION
            'Users can only punch attendance for their own employee record';
    END IF;

    IF v_account_status <> 'ACTIVE' THEN
        RAISE EXCEPTION 'Inactive users cannot punch attendance';
    END IF;

    -- Never trust timestamps supplied by the client.
    NEW.punched_at := clock_timestamp();
    NEW.created_at := clock_timestamp();

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_attendance_punch
BEFORE INSERT ON attendance_punches
FOR EACH ROW
EXECUTE FUNCTION validate_attendance_punch();

-- ---------------------------------------------------------
-- 4. Prevent modification or deletion of punch history
-- ---------------------------------------------------------

CREATE OR REPLACE FUNCTION prevent_attendance_punch_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION
        'Attendance punch records are immutable and cannot be modified or deleted';
END;
$$;

CREATE TRIGGER trg_prevent_attendance_punch_update
BEFORE UPDATE OR DELETE ON attendance_punches
FOR EACH ROW
EXECUTE FUNCTION prevent_attendance_punch_mutation();

-- ---------------------------------------------------------
-- 5. Table and column comments
-- ---------------------------------------------------------

COMMENT ON TABLE attendance_punches IS
'Immutable employee attendance punch events. Daily attendance is derived from these events.';

COMMENT ON COLUMN attendance_punches.idempotency_key IS
'Client-generated UUID used to prevent duplicate punch submissions.';

COMMENT ON COLUMN attendance_punches.punched_at IS
'Server-generated timestamp of the attendance punch.';
