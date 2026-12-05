
-- =========================================================
-- 005_leave_management.sql
-- =========================================================

CREATE TABLE IF NOT EXISTS leave_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(100) NOT NULL,
    code VARCHAR(30) NOT NULL UNIQUE,
    description TEXT,

    annual_quota NUMERIC(7,2) NOT NULL DEFAULT 0
        CHECK (annual_quota >= 0),

    max_consecutive_days NUMERIC(7,2)
        CHECK (
            max_consecutive_days IS NULL
            OR max_consecutive_days > 0
        ),

    is_paid BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX IF NOT EXISTS idx_leave_types_active
ON leave_types(is_active);


-- =========================================================
-- Employee leave balance
-- =========================================================

CREATE TABLE IF NOT EXISTS leave_balances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID NOT NULL
        REFERENCES employees(id) ON DELETE RESTRICT,

    leave_type_id UUID NOT NULL
        REFERENCES leave_types(id) ON DELETE RESTRICT,

    leave_year INTEGER NOT NULL
        CHECK (leave_year BETWEEN 2000 AND 2200),

    allocated_days NUMERIC(7,2) NOT NULL DEFAULT 0
        CHECK (allocated_days >= 0),

    used_days NUMERIC(7,2) NOT NULL DEFAULT 0
        CHECK (used_days >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT uq_leave_balance_employee_type_year
        UNIQUE (employee_id, leave_type_id, leave_year),

    CONSTRAINT chk_leave_balance_used
        CHECK (used_days <= allocated_days)
);

CREATE INDEX IF NOT EXISTS idx_leave_balances_employee
ON leave_balances(employee_id, leave_year);

CREATE INDEX IF NOT EXISTS idx_leave_balances_type
ON leave_balances(leave_type_id, leave_year);


-- =========================================================
-- Leave applications
-- =========================================================

CREATE TABLE IF NOT EXISTS leave_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID NOT NULL
        REFERENCES employees(id) ON DELETE RESTRICT,

    leave_type_id UUID NOT NULL
        REFERENCES leave_types(id) ON DELETE RESTRICT,

    start_date DATE NOT NULL,
    end_date DATE NOT NULL,

    total_days NUMERIC(7,2) NOT NULL
        CHECK (total_days > 0),

    reason TEXT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (
            status IN (
                'PENDING',
                'APPROVED',
                'REJECTED',
                'CANCELLED'
            )
        ),

    applied_by_user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    reviewed_by_user_id UUID
        REFERENCES users(id) ON DELETE RESTRICT,

    reviewed_at TIMESTAMPTZ,
    rejection_reason TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT chk_leave_application_dates
        CHECK (end_date >= start_date),

    CONSTRAINT chk_leave_review_data
        CHECK (
            (
                status = 'PENDING'
                AND reviewed_by_user_id IS NULL
                AND reviewed_at IS NULL
            )
            OR
            (
                status = 'APPROVED'
                AND reviewed_by_user_id IS NOT NULL
                AND reviewed_at IS NOT NULL
                AND rejection_reason IS NULL
            )
            OR
            (
                status = 'REJECTED'
                AND reviewed_by_user_id IS NOT NULL
                AND reviewed_at IS NOT NULL
                AND rejection_reason IS NOT NULL
            )
            OR
            (
                status = 'CANCELLED'
            )
        )
);

CREATE INDEX IF NOT EXISTS idx_leave_applications_employee
ON leave_applications(employee_id, start_date DESC);

CREATE INDEX IF NOT EXISTS idx_leave_applications_status
ON leave_applications(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_leave_applications_dates
ON leave_applications(start_date, end_date);


-- =========================================================
-- Leave balance transaction / audit
-- =========================================================

CREATE TABLE IF NOT EXISTS leave_balance_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    leave_balance_id UUID NOT NULL
        REFERENCES leave_balances(id) ON DELETE RESTRICT,

    leave_application_id UUID
        REFERENCES leave_applications(id) ON DELETE RESTRICT,

    transaction_type VARCHAR(20) NOT NULL
        CHECK (
            transaction_type IN (
                'ALLOCATION',
                'ADJUSTMENT',
                'DEDUCTION',
                'REVERSAL'
            )
        ),

    days NUMERIC(7,2) NOT NULL
        CHECK (days > 0),

    description TEXT,

    performed_by_user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX IF NOT EXISTS idx_leave_transactions_balance
ON leave_balance_transactions(leave_balance_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_leave_transactions_application
ON leave_balance_transactions(leave_application_id);


-- =========================================================
-- Updated-at triggers
-- =========================================================

CREATE OR REPLACE FUNCTION set_leave_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = clock_timestamp();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_leave_types_updated_at
ON leave_types;

CREATE TRIGGER trg_leave_types_updated_at
BEFORE UPDATE ON leave_types
FOR EACH ROW
EXECUTE FUNCTION set_leave_updated_at();

DROP TRIGGER IF EXISTS trg_leave_balances_updated_at
ON leave_balances;

CREATE TRIGGER trg_leave_balances_updated_at
BEFORE UPDATE ON leave_balances
FOR EACH ROW
EXECUTE FUNCTION set_leave_updated_at();

DROP TRIGGER IF EXISTS trg_leave_applications_updated_at
ON leave_applications;

CREATE TRIGGER trg_leave_applications_updated_at
BEFORE UPDATE ON leave_applications
FOR EACH ROW
EXECUTE FUNCTION set_leave_updated_at();
