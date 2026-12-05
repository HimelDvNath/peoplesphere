
-- =========================================================
-- 006_payroll_management.sql
-- =========================================================

-- 1. Salary components
CREATE TABLE IF NOT EXISTS salary_components (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    code VARCHAR(40) NOT NULL UNIQUE,
    component_type VARCHAR(20) NOT NULL
        CHECK (component_type IN ('EARNING', 'DEDUCTION')),
    calculation_type VARCHAR(20) NOT NULL
        CHECK (calculation_type IN ('FIXED', 'PERCENTAGE')),
    description TEXT,
    is_taxable BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

-- 2. Salary structures
CREATE TABLE IF NOT EXISTS salary_structures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,
    currency CHAR(3) NOT NULL DEFAULT 'BDT',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

-- 3. Components inside salary structures
CREATE TABLE IF NOT EXISTS salary_structure_components (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    salary_structure_id UUID NOT NULL
        REFERENCES salary_structures(id) ON DELETE RESTRICT,
    salary_component_id UUID NOT NULL
        REFERENCES salary_components(id) ON DELETE RESTRICT,
    amount NUMERIC(14,2),
    percentage NUMERIC(7,4),
    percentage_base VARCHAR(20)
        CHECK (percentage_base IN ('BASIC', 'GROSS')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT uq_salary_structure_component
        UNIQUE (salary_structure_id, salary_component_id),

    CONSTRAINT chk_salary_component_value
        CHECK (
            (amount IS NOT NULL AND amount >= 0
                AND percentage IS NULL)
            OR
            (percentage IS NOT NULL AND percentage >= 0
                AND amount IS NULL)
        )
);

CREATE INDEX IF NOT EXISTS idx_salary_structure_components_structure
ON salary_structure_components(salary_structure_id);

-- 4. Employee salary assignments (history preserved)
CREATE TABLE IF NOT EXISTS employee_salary_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL
        REFERENCES employees(id) ON DELETE RESTRICT,
    salary_structure_id UUID NOT NULL
        REFERENCES salary_structures(id) ON DELETE RESTRICT,
    base_salary NUMERIC(14,2) NOT NULL CHECK (base_salary > 0),
    effective_from DATE NOT NULL,
    effective_to DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'INACTIVE')),
    notes TEXT,
    created_by_user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT chk_salary_assignment_dates
        CHECK (effective_to IS NULL OR effective_to >= effective_from)
);

CREATE INDEX IF NOT EXISTS idx_salary_assignments_employee
ON employee_salary_assignments(employee_id, effective_from DESC);

CREATE UNIQUE INDEX IF NOT EXISTS uq_salary_assignment_current
ON employee_salary_assignments(employee_id)
WHERE status = 'ACTIVE' AND effective_to IS NULL;

-- 5. Payroll frequency settings (one active setting)
CREATE TABLE IF NOT EXISTS payroll_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    frequency VARCHAR(20) NOT NULL
        CHECK (frequency IN ('MONTHLY', 'WEEKLY', 'CUSTOM')),
    custom_period_days INTEGER,
    effective_from DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_by_user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT chk_payroll_custom_period
        CHECK (
            (frequency = 'CUSTOM'
                AND custom_period_days BETWEEN 1 AND 365)
            OR
            (frequency <> 'CUSTOM'
                AND custom_period_days IS NULL)
        )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_payroll_active_setting
ON payroll_settings(is_active)
WHERE is_active = TRUE;

-- 6. Payroll runs
CREATE TABLE IF NOT EXISTS payroll_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    pay_date DATE NOT NULL,
    frequency VARCHAR(20) NOT NULL
        CHECK (frequency IN ('MONTHLY', 'WEEKLY', 'CUSTOM')),
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT', 'FINALIZED', 'CANCELLED')),
    employee_count INTEGER NOT NULL DEFAULT 0,
    total_earnings NUMERIC(16,2) NOT NULL DEFAULT 0,
    total_deductions NUMERIC(16,2) NOT NULL DEFAULT 0,
    total_net_pay NUMERIC(16,2) NOT NULL DEFAULT 0,
    created_by_user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    finalized_by_user_id UUID
        REFERENCES users(id) ON DELETE RESTRICT,
    finalized_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT chk_payroll_run_dates
        CHECK (period_end >= period_start),

    CONSTRAINT chk_payroll_finalization
        CHECK (
            (status = 'FINALIZED'
                AND finalized_by_user_id IS NOT NULL
                AND finalized_at IS NOT NULL)
            OR
            (status <> 'FINALIZED')
        ),

    CONSTRAINT uq_payroll_period
        UNIQUE (period_start, period_end)
);

CREATE INDEX IF NOT EXISTS idx_payroll_runs_status
ON payroll_runs(status, period_start DESC);

-- 7. Payroll employee snapshots
CREATE TABLE IF NOT EXISTS payroll_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_run_id UUID NOT NULL
        REFERENCES payroll_runs(id) ON DELETE RESTRICT,
    employee_id UUID NOT NULL
        REFERENCES employees(id) ON DELETE RESTRICT,
    salary_assignment_id UUID NOT NULL
        REFERENCES employee_salary_assignments(id) ON DELETE RESTRICT,

    employee_code VARCHAR(50) NOT NULL,
    employee_name VARCHAR(200) NOT NULL,
    salary_structure_name VARCHAR(120) NOT NULL,
    currency CHAR(3) NOT NULL,

    base_salary NUMERIC(14,2) NOT NULL,
    period_days INTEGER NOT NULL,
    earnings_total NUMERIC(14,2) NOT NULL DEFAULT 0,
    deductions_total NUMERIC(14,2) NOT NULL DEFAULT 0,
    gross_salary NUMERIC(14,2) NOT NULL DEFAULT 0,
    net_salary NUMERIC(14,2) NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT uq_payroll_item_employee
        UNIQUE (payroll_run_id, employee_id)
);

CREATE INDEX IF NOT EXISTS idx_payroll_items_employee
ON payroll_items(employee_id, created_at DESC);

-- 8. Payroll component snapshots
CREATE TABLE IF NOT EXISTS payroll_item_components (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_item_id UUID NOT NULL
        REFERENCES payroll_items(id) ON DELETE RESTRICT,
    component_name VARCHAR(100) NOT NULL,
    component_code VARCHAR(40) NOT NULL,
    component_type VARCHAR(20) NOT NULL
        CHECK (component_type IN ('EARNING', 'DEDUCTION')),
    calculation_type VARCHAR(20) NOT NULL
        CHECK (calculation_type IN ('FIXED', 'PERCENTAGE')),
    calculation_value NUMERIC(14,4) NOT NULL,
    calculated_amount NUMERIC(14,2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX IF NOT EXISTS idx_payroll_item_components_item
ON payroll_item_components(payroll_item_id);

-- 9. Updated-at trigger
CREATE OR REPLACE FUNCTION set_payroll_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = clock_timestamp();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    table_name TEXT;
BEGIN
    FOREACH table_name IN ARRAY ARRAY[
        'salary_components',
        'salary_structures',
        'employee_salary_assignments',
        'payroll_settings',
        'payroll_runs'
    ]
    LOOP
        EXECUTE format(
            'DROP TRIGGER IF EXISTS trg_%I_updated_at ON %I',
            table_name,
            table_name
        );

        EXECUTE format(
            'CREATE TRIGGER trg_%I_updated_at
             BEFORE UPDATE ON %I
             FOR EACH ROW EXECUTE FUNCTION set_payroll_updated_at()',
            table_name,
            table_name
        );
    END LOOP;
END;
$$;

-- 10. Protect finalized payroll snapshots from modification
CREATE OR REPLACE FUNCTION prevent_finalized_payroll_item_change()
RETURNS TRIGGER AS $$
DECLARE
    run_status VARCHAR(20);
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT status INTO run_status
        FROM payroll_runs
        WHERE id = NEW.payroll_run_id;
    ELSE
        SELECT status INTO run_status
        FROM payroll_runs
        WHERE id = OLD.payroll_run_id;
    END IF;

    IF run_status = 'FINALIZED' THEN
        RAISE EXCEPTION 'Finalized payroll snapshots are immutable';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_payroll_items_immutable
ON payroll_items;

CREATE TRIGGER trg_payroll_items_immutable
BEFORE INSERT OR UPDATE OR DELETE ON payroll_items
FOR EACH ROW
EXECUTE FUNCTION prevent_finalized_payroll_item_change();

CREATE OR REPLACE FUNCTION prevent_finalized_payroll_component_change()
RETURNS TRIGGER AS $$
DECLARE
    item_id UUID;
    run_status VARCHAR(20);
BEGIN
    item_id := CASE
        WHEN TG_OP = 'DELETE' THEN OLD.payroll_item_id
        ELSE NEW.payroll_item_id
    END;

    SELECT pr.status INTO run_status
    FROM payroll_items pi
    INNER JOIN payroll_runs pr
        ON pr.id = pi.payroll_run_id
    WHERE pi.id = item_id;

    IF run_status = 'FINALIZED' THEN
        RAISE EXCEPTION 'Finalized payroll component snapshots are immutable';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_payroll_components_immutable
ON payroll_item_components;

CREATE TRIGGER trg_payroll_components_immutable
BEFORE INSERT OR UPDATE OR DELETE ON payroll_item_components
FOR EACH ROW
EXECUTE FUNCTION prevent_finalized_payroll_component_change();

-- Finalized payroll runs cannot be changed or deleted
CREATE OR REPLACE FUNCTION prevent_finalized_payroll_run_change()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status = 'FINALIZED' THEN
        RAISE EXCEPTION 'Finalized payroll runs are immutable';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_payroll_run_immutable
ON payroll_runs;

CREATE TRIGGER trg_payroll_run_immutable
BEFORE UPDATE OR DELETE ON payroll_runs
FOR EACH ROW
EXECUTE FUNCTION prevent_finalized_payroll_run_change();
