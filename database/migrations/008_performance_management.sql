-- =========================================================
-- PERFORMANCE CYCLES
-- =========================================================

CREATE TABLE performance_cycles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(150) NOT NULL,
    description TEXT,

    start_date DATE NOT NULL,
    end_date DATE NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
        CHECK (
            status IN (
                'DRAFT',
                'ACTIVE',
                'UNDER_REVIEW',
                'COMPLETED',
                'CANCELLED'
            )
        ),

    created_by_user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT performance_cycle_date_check
        CHECK (start_date <= end_date),

    CONSTRAINT performance_cycle_name_date_unique
        UNIQUE (name, start_date, end_date)
);

CREATE INDEX idx_performance_cycles_status
    ON performance_cycles(status);

CREATE INDEX idx_performance_cycles_dates
    ON performance_cycles(start_date, end_date);


-- =========================================================
-- PERFORMANCE GOALS
-- =========================================================

CREATE TABLE performance_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    cycle_id UUID NOT NULL
        REFERENCES performance_cycles(id) ON DELETE RESTRICT,

    employee_id UUID NOT NULL
        REFERENCES employees(id) ON DELETE RESTRICT,

    title VARCHAR(200) NOT NULL,
    description TEXT,

    measurement_criteria TEXT,
    target_value VARCHAR(255),

    weight NUMERIC(5,2) NOT NULL DEFAULT 0
        CHECK (weight >= 0 AND weight <= 100),

    progress_percentage NUMERIC(5,2) NOT NULL DEFAULT 0
        CHECK (
            progress_percentage >= 0
            AND progress_percentage <= 100
        ),

    self_rating NUMERIC(3,2)
        CHECK (self_rating >= 0 AND self_rating <= 5),

    manager_rating NUMERIC(3,2)
        CHECK (manager_rating >= 0 AND manager_rating <= 5),

    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
        CHECK (
            status IN (
                'DRAFT',
                'ACTIVE',
                'COMPLETED',
                'CANCELLED'
            )
        ),

    created_by_user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT performance_goal_employee_cycle_unique
        UNIQUE (id, cycle_id, employee_id)
);

CREATE INDEX idx_performance_goals_cycle_employee
    ON performance_goals(cycle_id, employee_id);

CREATE INDEX idx_performance_goals_employee
    ON performance_goals(employee_id);

CREATE INDEX idx_performance_goals_status
    ON performance_goals(status);


-- =========================================================
-- PERFORMANCE REVIEWS
-- One review per employee per performance cycle
-- =========================================================

CREATE TABLE performance_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    cycle_id UUID NOT NULL
        REFERENCES performance_cycles(id) ON DELETE RESTRICT,

    employee_id UUID NOT NULL
        REFERENCES employees(id) ON DELETE RESTRICT,

    self_rating NUMERIC(3,2)
        CHECK (self_rating >= 0 AND self_rating <= 5),

    self_comments TEXT,
    self_submitted_at TIMESTAMPTZ,

    manager_rating NUMERIC(3,2)
        CHECK (manager_rating >= 0 AND manager_rating <= 5),

    manager_comments TEXT,

    reviewed_by_employee_id UUID
        REFERENCES employees(id) ON DELETE RESTRICT,

    manager_submitted_at TIMESTAMPTZ,

    final_rating NUMERIC(3,2)
        CHECK (final_rating >= 0 AND final_rating <= 5),

    hr_comments TEXT,

    finalized_by_user_id UUID
        REFERENCES users(id) ON DELETE RESTRICT,

    finalized_at TIMESTAMPTZ,

    status VARCHAR(25) NOT NULL DEFAULT 'DRAFT'
        CHECK (
            status IN (
                'DRAFT',
                'SELF_SUBMITTED',
                'MANAGER_REVIEWED',
                'FINALIZED'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT performance_review_employee_cycle_unique
        UNIQUE (cycle_id, employee_id)
);

CREATE INDEX idx_performance_reviews_cycle
    ON performance_reviews(cycle_id);

CREATE INDEX idx_performance_reviews_employee
    ON performance_reviews(employee_id);

CREATE INDEX idx_performance_reviews_manager
    ON performance_reviews(reviewed_by_employee_id);

CREATE INDEX idx_performance_reviews_status
    ON performance_reviews(status);


-- =========================================================
-- UPDATED_AT TRIGGER
-- =========================================================

CREATE OR REPLACE FUNCTION set_performance_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = clock_timestamp();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_performance_cycles_updated_at
BEFORE UPDATE ON performance_cycles
FOR EACH ROW
EXECUTE FUNCTION set_performance_updated_at();

CREATE TRIGGER trg_performance_goals_updated_at
BEFORE UPDATE ON performance_goals
FOR EACH ROW
EXECUTE FUNCTION set_performance_updated_at();

CREATE TRIGGER trg_performance_reviews_updated_at
BEFORE UPDATE ON performance_reviews
FOR EACH ROW
EXECUTE FUNCTION set_performance_updated_at();