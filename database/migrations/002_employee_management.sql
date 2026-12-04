
-- =====================================================
-- Migration: 002_employee_management
-- Module: Employee Management
-- Database: PostgreSQL
-- =====================================================


-- 1. Employee Code Sequence

CREATE SEQUENCE employee_code_seq
    START WITH 1
    INCREMENT BY 1;


-- 2. Employees

CREATE TABLE employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_code VARCHAR(20) NOT NULL UNIQUE
        DEFAULT (
            'EMP-' || TO_CHAR(
                NEXTVAL('employee_code_seq'),
                'FM0000'
            )
        ),

    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,

    personal_email VARCHAR(255),
    phone VARCHAR(20) NOT NULL UNIQUE,

    date_of_birth DATE,

    gender VARCHAR(20),
    blood_group VARCHAR(5),
    marital_status VARCHAR(20),

    profile_image_url TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT employees_first_name_check
        CHECK (LENGTH(TRIM(first_name)) > 0),

    CONSTRAINT employees_last_name_check
        CHECK (LENGTH(TRIM(last_name)) > 0),

    CONSTRAINT employees_gender_check
        CHECK (
            gender IS NULL
            OR gender IN ('MALE', 'FEMALE', 'OTHER')
        ),

    CONSTRAINT employees_blood_group_check
        CHECK (
            blood_group IS NULL
            OR blood_group IN (
                'A+', 'A-', 'B+', 'B-',
                'AB+', 'AB-', 'O+', 'O-'
            )
        ),

    CONSTRAINT employees_marital_status_check
        CHECK (
            marital_status IS NULL
            OR marital_status IN (
                'SINGLE', 'MARRIED',
                'DIVORCED', 'WIDOWED'
            )
        )
);

CREATE UNIQUE INDEX idx_employees_personal_email
    ON employees (LOWER(personal_email))
    WHERE personal_email IS NOT NULL;


-- 3. Employee Employments

CREATE TABLE employee_employments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID NOT NULL,
    job_position_id UUID NOT NULL,
    reporting_manager_id UUID,

    joining_date DATE NOT NULL,

    employment_type VARCHAR(30) NOT NULL,
    employment_status VARCHAR(30) NOT NULL DEFAULT 'PROBATION',

    probation_end_date DATE,
    confirmation_date DATE,

    resignation_date DATE,
    termination_date DATE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT employee_employments_employee_fk
        FOREIGN KEY (employee_id)
        REFERENCES employees(id)
        ON DELETE RESTRICT,

    CONSTRAINT employee_employments_position_fk
        FOREIGN KEY (job_position_id)
        REFERENCES job_positions(id)
        ON DELETE RESTRICT,

    CONSTRAINT employee_employments_manager_fk
        FOREIGN KEY (reporting_manager_id)
        REFERENCES employees(id)
        ON DELETE RESTRICT,

    CONSTRAINT employee_employments_type_check
        CHECK (
            employment_type IN (
                'PERMANENT',
                'CONTRACTUAL',
                'INTERN',
                'PART_TIME'
            )
        ),

    CONSTRAINT employee_employments_status_check
        CHECK (
            employment_status IN (
                'PROBATION',
                'ACTIVE',
                'RESIGNED',
                'TERMINATED'
            )
        ),

    CONSTRAINT employee_employments_manager_check
        CHECK (
            reporting_manager_id IS NULL
            OR reporting_manager_id <> employee_id
        ),

    CONSTRAINT employee_employments_probation_date_check
        CHECK (
            probation_end_date IS NULL
            OR probation_end_date >= joining_date
        ),

    CONSTRAINT employee_employments_confirmation_date_check
        CHECK (
            confirmation_date IS NULL
            OR confirmation_date >= joining_date
        ),

    CONSTRAINT employee_employments_resignation_date_check
        CHECK (
            (
                employment_status = 'RESIGNED'
                AND resignation_date IS NOT NULL
            )
            OR
            (
                employment_status <> 'RESIGNED'
                AND resignation_date IS NULL
            )
        ),

    CONSTRAINT employee_employments_termination_date_check
        CHECK (
            (
                employment_status = 'TERMINATED'
                AND termination_date IS NOT NULL
            )
            OR
            (
                employment_status <> 'TERMINATED'
                AND termination_date IS NULL
            )
        ),

    CONSTRAINT employee_employments_end_date_check
        CHECK (
            resignation_date IS NULL
            OR resignation_date >= joining_date
        ),

    CONSTRAINT employee_employments_termination_order_check
        CHECK (
            termination_date IS NULL
            OR termination_date >= joining_date
        )
);

-- Only one current employment per employee.
CREATE UNIQUE INDEX idx_employee_employments_current
    ON employee_employments(employee_id)
    WHERE employment_status IN ('PROBATION', 'ACTIVE');

CREATE INDEX idx_employee_employments_position
    ON employee_employments(job_position_id);

CREATE INDEX idx_employee_employments_manager
    ON employee_employments(reporting_manager_id);


-- 4. Employee Addresses

CREATE TABLE employee_addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID NOT NULL,

    address_type VARCHAR(20) NOT NULL,

    address_line TEXT NOT NULL,
    city VARCHAR(100),
    district VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100) NOT NULL DEFAULT 'Bangladesh',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT employee_addresses_employee_fk
        FOREIGN KEY (employee_id)
        REFERENCES employees(id)
        ON DELETE RESTRICT,

    CONSTRAINT employee_addresses_type_check
        CHECK (
            address_type IN ('PRESENT', 'PERMANENT')
        ),

    CONSTRAINT employee_addresses_line_check
        CHECK (LENGTH(TRIM(address_line)) > 0),

    CONSTRAINT employee_addresses_unique_type
        UNIQUE (employee_id, address_type)
);


-- 5. Employee Documents

CREATE TABLE employee_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID NOT NULL,

    document_type VARCHAR(50) NOT NULL,
    document_number VARCHAR(100),

    file_url TEXT NOT NULL,
    expiry_date DATE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT employee_documents_employee_fk
        FOREIGN KEY (employee_id)
        REFERENCES employees(id)
        ON DELETE RESTRICT,

    CONSTRAINT employee_documents_type_check
        CHECK (
            document_type IN (
                'NID',
                'PASSPORT',
                'CV',
                'CERTIFICATE',
                'OTHER'
            )
        ),

    CONSTRAINT employee_documents_file_check
        CHECK (LENGTH(TRIM(file_url)) > 0)
);


-- 6. Employee Education

CREATE TABLE employee_education (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID NOT NULL,

    degree VARCHAR(150) NOT NULL,
    institution VARCHAR(200) NOT NULL,
    subject VARCHAR(150),

    passing_year INTEGER,
    result VARCHAR(50),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT employee_education_employee_fk
        FOREIGN KEY (employee_id)
        REFERENCES employees(id)
        ON DELETE RESTRICT,

    CONSTRAINT employee_education_passing_year_check
        CHECK (
            passing_year IS NULL
            OR passing_year BETWEEN 1900 AND 2100
        )
);


-- 7. Employee Experiences

CREATE TABLE employee_experiences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID NOT NULL,

    company_name VARCHAR(200) NOT NULL,
    designation VARCHAR(150) NOT NULL,

    start_date DATE NOT NULL,
    end_date DATE,

    responsibilities TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT employee_experiences_employee_fk
        FOREIGN KEY (employee_id)
        REFERENCES employees(id)
        ON DELETE RESTRICT,

    CONSTRAINT employee_experiences_date_check
        CHECK (
            end_date IS NULL
            OR end_date >= start_date
        )
);


-- 8. Foreign Key Indexes

CREATE INDEX idx_employee_addresses_employee
    ON employee_addresses(employee_id);

CREATE INDEX idx_employee_documents_employee
    ON employee_documents(employee_id);

CREATE INDEX idx_employee_education_employee
    ON employee_education(employee_id);

CREATE INDEX idx_employee_experiences_employee
    ON employee_experiences(employee_id);


-- =====================================================
-- End of Migration
-- =====================================================
