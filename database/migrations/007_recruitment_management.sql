
-- =========================================================
-- 007_recruitment_management.sql
-- =========================================================

-- 1. Job requisitions
CREATE TABLE IF NOT EXISTS job_requisitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    requisition_code VARCHAR(40) NOT NULL UNIQUE,

    job_position_id UUID NOT NULL
        REFERENCES job_positions(id) ON DELETE RESTRICT,

    title VARCHAR(150) NOT NULL,
    description TEXT,
    requirements TEXT,

    employment_type VARCHAR(30) NOT NULL
        CHECK (
            employment_type IN (
                'FULL_TIME',
                'PART_TIME',
                'CONTRACT',
                'INTERNSHIP',
                'TEMPORARY'
            )
        ),

    vacancies INTEGER NOT NULL DEFAULT 1
        CHECK (vacancies > 0),

    min_salary NUMERIC(14,2),
    max_salary NUMERIC(14,2),

    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
        CHECK (
            status IN (
                'DRAFT',
                'PENDING',
                'APPROVED',
                'REJECTED',
                'OPEN',
                'CLOSED',
                'CANCELLED'
            )
        ),

    requested_by_user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    approved_by_user_id UUID
        REFERENCES users(id) ON DELETE RESTRICT,

    approved_at TIMESTAMPTZ,
    closing_date DATE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT chk_requisition_salary
        CHECK (
            min_salary IS NULL
            OR max_salary IS NULL
            OR max_salary >= min_salary
        )
);

CREATE INDEX IF NOT EXISTS idx_job_requisitions_status
ON job_requisitions(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_job_requisitions_position
ON job_requisitions(job_position_id);


-- 2. Candidates
CREATE TABLE IF NOT EXISTS candidates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,

    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(30),

    date_of_birth DATE,
    gender VARCHAR(20),

    current_company VARCHAR(150),
    current_designation VARCHAR(150),

    total_experience_years NUMERIC(5,2)
        CHECK (
            total_experience_years IS NULL
            OR total_experience_years >= 0
        ),

    resume_url TEXT,
    linkedin_url TEXT,
    portfolio_url TEXT,

    source VARCHAR(50),

    notes TEXT,

    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'BLACKLISTED', 'ARCHIVED')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX IF NOT EXISTS idx_candidates_name
ON candidates(first_name, last_name);

CREATE INDEX IF NOT EXISTS idx_candidates_email
ON candidates(email);


-- 3. Job applications
CREATE TABLE IF NOT EXISTS job_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    requisition_id UUID NOT NULL
        REFERENCES job_requisitions(id) ON DELETE RESTRICT,

    candidate_id UUID NOT NULL
        REFERENCES candidates(id) ON DELETE RESTRICT,

    applied_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    cover_letter TEXT,

    expected_salary NUMERIC(14,2),

    notice_period_days INTEGER
        CHECK (
            notice_period_days IS NULL
            OR notice_period_days >= 0
        ),

    status VARCHAR(30) NOT NULL DEFAULT 'APPLIED'
        CHECK (
            status IN (
                'APPLIED',
                'SCREENING',
                'SHORTLISTED',
                'INTERVIEW',
                'SELECTED',
                'OFFERED',
                'HIRED',
                'REJECTED',
                'WITHDRAWN'
            )
        ),

    rejection_reason TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT uq_requisition_candidate
        UNIQUE (requisition_id, candidate_id)
);

CREATE INDEX IF NOT EXISTS idx_job_applications_requisition
ON job_applications(requisition_id, status);

CREATE INDEX IF NOT EXISTS idx_job_applications_candidate
ON job_applications(candidate_id, applied_at DESC);


-- 4. Interview schedules
CREATE TABLE IF NOT EXISTS interview_rounds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    application_id UUID NOT NULL
        REFERENCES job_applications(id) ON DELETE RESTRICT,

    round_name VARCHAR(100) NOT NULL,

    interview_type VARCHAR(20) NOT NULL
        CHECK (
            interview_type IN (
                'PHONE',
                'VIDEO',
                'ONSITE',
                'TECHNICAL',
                'HR'
            )
        ),

    scheduled_at TIMESTAMPTZ NOT NULL,

    duration_minutes INTEGER NOT NULL DEFAULT 60
        CHECK (duration_minutes BETWEEN 1 AND 1440),

    location_or_link TEXT,

    status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED'
        CHECK (
            status IN (
                'SCHEDULED',
                'COMPLETED',
                'CANCELLED',
                'RESCHEDULED'
            )
        ),

    created_by_user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX IF NOT EXISTS idx_interview_rounds_application
ON interview_rounds(application_id, scheduled_at);

CREATE INDEX IF NOT EXISTS idx_interview_rounds_schedule
ON interview_rounds(scheduled_at, status);


-- 5. Interview feedback
CREATE TABLE IF NOT EXISTS interview_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    interview_round_id UUID NOT NULL
        REFERENCES interview_rounds(id) ON DELETE RESTRICT,

    interviewer_employee_id UUID NOT NULL
        REFERENCES employees(id) ON DELETE RESTRICT,

    technical_score NUMERIC(4,2),
    communication_score NUMERIC(4,2),
    problem_solving_score NUMERIC(4,2),

    overall_score NUMERIC(4,2),

    recommendation VARCHAR(20) NOT NULL
        CHECK (
            recommendation IN (
                'STRONG_YES',
                'YES',
                'NEUTRAL',
                'NO',
                'STRONG_NO'
            )
        ),

    comments TEXT NOT NULL,

    submitted_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT chk_interview_scores
        CHECK (
            (technical_score IS NULL OR technical_score BETWEEN 0 AND 10)
            AND
            (communication_score IS NULL OR communication_score BETWEEN 0 AND 10)
            AND
            (problem_solving_score IS NULL OR problem_solving_score BETWEEN 0 AND 10)
            AND
            (overall_score IS NULL OR overall_score BETWEEN 0 AND 10)
        ),

    CONSTRAINT uq_interviewer_feedback
        UNIQUE (interview_round_id, interviewer_employee_id)
);

CREATE INDEX IF NOT EXISTS idx_interview_feedback_round
ON interview_feedback(interview_round_id);


-- 6. Job offers
CREATE TABLE IF NOT EXISTS job_offers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    application_id UUID NOT NULL UNIQUE
        REFERENCES job_applications(id) ON DELETE RESTRICT,

    offered_salary NUMERIC(14,2) NOT NULL
        CHECK (offered_salary > 0),

    currency CHAR(3) NOT NULL DEFAULT 'BDT',

    joining_date DATE NOT NULL,

    offer_expiry_date DATE NOT NULL,

    employment_type VARCHAR(30) NOT NULL
        CHECK (
            employment_type IN (
                'FULL_TIME',
                'PART_TIME',
                'CONTRACT',
                'INTERNSHIP',
                'TEMPORARY'
            )
        ),

    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
        CHECK (
            status IN (
                'DRAFT',
                'SENT',
                'ACCEPTED',
                'REJECTED',
                'EXPIRED',
                'WITHDRAWN'
            )
        ),

    offer_letter_url TEXT,

    created_by_user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    responded_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT chk_offer_dates
        CHECK (offer_expiry_date >= joining_date)
);


-- Updated-at triggers
CREATE OR REPLACE FUNCTION set_recruitment_updated_at()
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
        'job_requisitions',
        'candidates',
        'job_applications',
        'interview_rounds',
        'job_offers'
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
             FOR EACH ROW
             EXECUTE FUNCTION set_recruitment_updated_at()',
            table_name,
            table_name
        );
    END LOOP;
END;
$$;
