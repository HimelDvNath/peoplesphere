
BEGIN;

-- =========================================
-- 1. Departments
-- =========================================

INSERT INTO departments (name, code, description)
VALUES
    ('Administration', 'ADMIN', 'Administration department'),
    ('Human Resources', 'HR', 'Human resources management'),
    ('Engineering', 'ENG', 'Software development and engineering'),
    ('Finance', 'FIN', 'Finance and accounting')
ON CONFLICT (code) DO NOTHING;


-- =========================================
-- 2. Designations
-- =========================================

INSERT INTO designations (name, code, level, description)
VALUES
    ('Chief Executive Officer', 'CEO', 10, 'Organization head'),
    ('HR Manager', 'HR_MANAGER', 7, 'Human resources manager'),
    ('Engineering Manager', 'ENG_MANAGER', 7, 'Engineering team manager'),
    ('Senior Software Engineer', 'SENIOR_SE', 5, 'Senior software engineer'),
    ('Software Engineer', 'SOFTWARE_ENG', 4, 'Software engineer'),
    ('Accountant', 'ACCOUNTANT', 4, 'Finance and accounting officer')
ON CONFLICT (code) DO NOTHING;


-- =========================================
-- 3. Job Positions
-- =========================================

-- Top-level position
INSERT INTO job_positions (
    department_id,
    designation_id,
    position_code,
    description
)
SELECT
    d.id,
    des.id,
    'ADMIN-CEO',
    'Chief executive position'
FROM departments d
CROSS JOIN designations des
WHERE d.code = 'ADMIN'
  AND des.code = 'CEO'
ON CONFLICT (position_code) DO NOTHING;


-- HR Manager
INSERT INTO job_positions (
    department_id,
    designation_id,
    position_code,
    description,
    reports_to_position_id
)
SELECT
    d.id,
    des.id,
    'HR-MANAGER',
    'Human resources department head',
    parent.id
FROM departments d
CROSS JOIN designations des
CROSS JOIN job_positions parent
WHERE d.code = 'HR'
  AND des.code = 'HR_MANAGER'
  AND parent.position_code = 'ADMIN-CEO'
ON CONFLICT (position_code) DO NOTHING;


-- Engineering Manager
INSERT INTO job_positions (
    department_id,
    designation_id,
    position_code,
    description,
    reports_to_position_id
)
SELECT
    d.id,
    des.id,
    'ENG-MANAGER',
    'Engineering department head',
    parent.id
FROM departments d
CROSS JOIN designations des
CROSS JOIN job_positions parent
WHERE d.code = 'ENG'
  AND des.code = 'ENG_MANAGER'
  AND parent.position_code = 'ADMIN-CEO'
ON CONFLICT (position_code) DO NOTHING;


-- Senior Software Engineer
INSERT INTO job_positions (
    department_id,
    designation_id,
    position_code,
    description,
    reports_to_position_id
)
SELECT
    d.id,
    des.id,
    'ENG-SENIOR-SE',
    'Senior software engineering position',
    parent.id
FROM departments d
CROSS JOIN designations des
CROSS JOIN job_positions parent
WHERE d.code = 'ENG'
  AND des.code = 'SENIOR_SE'
  AND parent.position_code = 'ENG-MANAGER'
ON CONFLICT (position_code) DO NOTHING;


-- Software Engineer
INSERT INTO job_positions (
    department_id,
    designation_id,
    position_code,
    description,
    reports_to_position_id
)
SELECT
    d.id,
    des.id,
    'ENG-SOFTWARE-ENG',
    'Software engineering position',
    parent.id
FROM departments d
CROSS JOIN designations des
CROSS JOIN job_positions parent
WHERE d.code = 'ENG'
  AND des.code = 'SOFTWARE_ENG'
  AND parent.position_code = 'ENG-MANAGER'
ON CONFLICT (position_code) DO NOTHING;


-- Accountant
INSERT INTO job_positions (
    department_id,
    designation_id,
    position_code,
    description,
    reports_to_position_id
)
SELECT
    d.id,
    des.id,
    'FIN-ACCOUNTANT',
    'Finance and accounting position',
    parent.id
FROM departments d
CROSS JOIN designations des
CROSS JOIN job_positions parent
WHERE d.code = 'FIN'
  AND des.code = 'ACCOUNTANT'
  AND parent.position_code = 'ADMIN-CEO'
ON CONFLICT (position_code) DO NOTHING;

COMMIT;
