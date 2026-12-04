
-- =====================================================
-- Migration: 001_organization
-- Module: Organization Management
-- Database: PostgreSQL
-- =====================================================

-- 1. Departments
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(100) NOT NULL,
    code VARCHAR(30) NOT NULL UNIQUE,
    description TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT departments_name_not_empty
        CHECK (LENGTH(TRIM(name)) > 0),

    CONSTRAINT departments_code_not_empty
        CHECK (LENGTH(TRIM(code)) > 0)
);


-- 2. Designations
CREATE TABLE designations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(100) NOT NULL,
    code VARCHAR(30) NOT NULL UNIQUE,

    level INTEGER,
    description TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT designations_name_not_empty
        CHECK (LENGTH(TRIM(name)) > 0),

    CONSTRAINT designations_code_not_empty
        CHECK (LENGTH(TRIM(code)) > 0),

    CONSTRAINT designations_level_positive
        CHECK (level IS NULL OR level > 0)
);


-- 3. Job Positions
CREATE TABLE job_positions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    department_id UUID NOT NULL,
    designation_id UUID NOT NULL,

    position_code VARCHAR(30) NOT NULL UNIQUE,
    description TEXT,

    employment_type VARCHAR(30) NOT NULL DEFAULT 'FULL_TIME',

    reports_to_position_id UUID,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT job_positions_department_fk
        FOREIGN KEY (department_id)
        REFERENCES departments(id)
        ON DELETE RESTRICT,

    CONSTRAINT job_positions_designation_fk
        FOREIGN KEY (designation_id)
        REFERENCES designations(id)
        ON DELETE RESTRICT,

    CONSTRAINT job_positions_parent_fk
        FOREIGN KEY (reports_to_position_id)
        REFERENCES job_positions(id)
        ON DELETE RESTRICT,

    CONSTRAINT job_positions_employment_type_check
        CHECK (
            employment_type IN (
                'FULL_TIME',
                'PART_TIME',
                'CONTRACTUAL',
                'INTERN'
            )
        ),

    CONSTRAINT job_positions_not_self_parent
        CHECK (
            reports_to_position_id IS NULL
            OR reports_to_position_id <> id
        ),

    CONSTRAINT job_positions_code_not_empty
        CHECK (LENGTH(TRIM(position_code)) > 0)
);


-- 4. Indexes

CREATE INDEX idx_job_positions_department
    ON job_positions(department_id);

CREATE INDEX idx_job_positions_designation
    ON job_positions(designation_id);

CREATE INDEX idx_job_positions_parent
    ON job_positions(reports_to_position_id);

CREATE INDEX idx_job_positions_active
    ON job_positions(is_active);
