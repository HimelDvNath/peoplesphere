
BEGIN;

-- ONBOARDING
CREATE TABLE IF NOT EXISTS onboarding_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
    start_date DATE NOT NULL,
    expected_completion_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS'
        CHECK (status IN ('IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    notes TEXT,
    created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (
        expected_completion_date IS NULL
        OR expected_completion_date >= start_date
    )
);

CREATE INDEX IF NOT EXISTS idx_onboarding_records_employee
    ON onboarding_records(employee_id);

CREATE INDEX IF NOT EXISTS idx_onboarding_records_status
    ON onboarding_records(status);

CREATE TABLE IF NOT EXISTS onboarding_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    onboarding_id UUID NOT NULL REFERENCES onboarding_records(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    assigned_to_employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    due_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'COMPLETED', 'VERIFIED', 'CANCELLED')),
    completed_at TIMESTAMPTZ,
    verified_at TIMESTAMPTZ,
    verified_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_onboarding_tasks_record
    ON onboarding_tasks(onboarding_id);

CREATE INDEX IF NOT EXISTS idx_onboarding_tasks_assignee
    ON onboarding_tasks(assigned_to_employee_id);

-- OFFBOARDING
CREATE TABLE IF NOT EXISTS exit_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
    requested_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    exit_type VARCHAR(20) NOT NULL
        CHECK (exit_type IN ('RESIGNATION', 'TERMINATION', 'CONTRACT_END', 'OTHER')),
    reason TEXT NOT NULL,
    requested_last_working_date DATE NOT NULL,
    approved_last_working_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED')),
    hr_remarks TEXT,
    approved_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_at TIMESTAMPTZ,
    finalized_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    finalized_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exit_requests_employee
    ON exit_requests(employee_id);

CREATE INDEX IF NOT EXISTS idx_exit_requests_status
    ON exit_requests(status);

CREATE TABLE IF NOT EXISTS exit_clearances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exit_request_id UUID NOT NULL REFERENCES exit_requests(id) ON DELETE CASCADE,
    department_name VARCHAR(150) NOT NULL,
    clearance_note TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'CLEARED', 'NOT_APPLICABLE')),
    cleared_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    cleared_at TIMESTAMPTZ,
    created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(exit_request_id, department_name)
);

CREATE INDEX IF NOT EXISTS idx_exit_clearances_request
    ON exit_clearances(exit_request_id);

-- updated_at triggers
CREATE OR REPLACE FUNCTION update_onboarding_offboarding_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_onboarding_records_updated_at ON onboarding_records;
CREATE TRIGGER trg_onboarding_records_updated_at
BEFORE UPDATE ON onboarding_records
FOR EACH ROW EXECUTE FUNCTION update_onboarding_offboarding_updated_at();

DROP TRIGGER IF EXISTS trg_onboarding_tasks_updated_at ON onboarding_tasks;
CREATE TRIGGER trg_onboarding_tasks_updated_at
BEFORE UPDATE ON onboarding_tasks
FOR EACH ROW EXECUTE FUNCTION update_onboarding_offboarding_updated_at();

DROP TRIGGER IF EXISTS trg_exit_requests_updated_at ON exit_requests;
CREATE TRIGGER trg_exit_requests_updated_at
BEFORE UPDATE ON exit_requests
FOR EACH ROW EXECUTE FUNCTION update_onboarding_offboarding_updated_at();

DROP TRIGGER IF EXISTS trg_exit_clearances_updated_at ON exit_clearances;
CREATE TRIGGER trg_exit_clearances_updated_at
BEFORE UPDATE ON exit_clearances
FOR EACH ROW EXECUTE FUNCTION update_onboarding_offboarding_updated_at();

COMMIT;
