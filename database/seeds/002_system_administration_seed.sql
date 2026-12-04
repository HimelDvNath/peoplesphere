
-- =====================================================
-- Seed: 002_system_administration_seed
-- Module: System Administration
-- Database: PostgreSQL
-- =====================================================

BEGIN;


-- =====================================================
-- 1. DEFAULT SYSTEM ROLES
-- =====================================================

INSERT INTO roles (
    name,
    description,
    is_system_role
)
VALUES
    (
        'SUPER_ADMIN',
        'Full access to all system modules and operations.',
        TRUE
    ),
    (
        'HR_ADMIN',
        'Administrative access to HR and employee management.',
        TRUE
    ),
    (
        'HR',
        'Handles employee records and HR operations.',
        TRUE
    ),
    (
        'MANAGER',
        'Manages assigned team operations.',
        TRUE
    ),
    (
        'EMPLOYEE',
        'Standard employee self-service access.',
        TRUE
    )
ON CONFLICT (name)
DO UPDATE SET
    description = EXCLUDED.description,
    is_system_role = TRUE,
    updated_at = NOW();


-- =====================================================
-- 2. DEFAULT PERMISSIONS
-- =====================================================

INSERT INTO permissions (
    name,
    module,
    description
)
VALUES

-- Organization Management
(
    'department.create',
    'organization',
    'Create departments'
),
(
    'department.read',
    'organization',
    'View departments'
),
(
    'department.update',
    'organization',
    'Update departments'
),
(
    'department.delete',
    'organization',
    'Delete departments'
),

(
    'designation.create',
    'organization',
    'Create designations'
),
(
    'designation.read',
    'organization',
    'View designations'
),
(
    'designation.update',
    'organization',
    'Update designations'
),
(
    'designation.delete',
    'organization',
    'Delete designations'
),

(
    'job_position.create',
    'organization',
    'Create job positions'
),
(
    'job_position.read',
    'organization',
    'View job positions'
),
(
    'job_position.update',
    'organization',
    'Update job positions'
),
(
    'job_position.delete',
    'organization',
    'Delete job positions'
),


-- Employee Management
(
    'employee.create',
    'employees',
    'Create employee records'
),
(
    'employee.read',
    'employees',
    'View employee records'
),
(
    'employee.update',
    'employees',
    'Update employee records'
),
(
    'employee.delete',
    'employees',
    'Delete employee records'
),
(
    'employee.status.update',
    'employees',
    'Update employee employment status'
),


-- Attendance Management
(
    'attendance.read',
    'attendance',
    'View attendance records'
),
(
    'attendance.punch',
    'attendance',
    'Create attendance punches'
),
(
    'attendance.update',
    'attendance',
    'Correct attendance records'
),


-- Leave Management
(
    'leave.apply',
    'leave',
    'Apply for leave'
),
(
    'leave.read',
    'leave',
    'View leave applications and balances'
),
(
    'leave.approve',
    'leave',
    'Approve leave applications'
),
(
    'leave.reject',
    'leave',
    'Reject leave applications'
),


-- Payroll Management
(
    'payroll.read',
    'payroll',
    'View payroll information'
),
(
    'payroll.create',
    'payroll',
    'Create payroll runs'
),
(
    'payroll.calculate',
    'payroll',
    'Calculate payroll'
),
(
    'payroll.review',
    'payroll',
    'Review payroll'
),
(
    'payroll.approve',
    'payroll',
    'Approve payroll'
),
(
    'payroll.finalize',
    'payroll',
    'Finalize payroll'
),
(
    'payroll.pay',
    'payroll',
    'Mark payroll as paid'
),


-- Recruitment Management
(
    'recruitment.create',
    'recruitment',
    'Create recruitment records'
),
(
    'recruitment.read',
    'recruitment',
    'View recruitment records'
),
(
    'recruitment.update',
    'recruitment',
    'Update recruitment records'
),


-- Performance Management
(
    'performance.create',
    'performance',
    'Create performance reviews'
),
(
    'performance.read',
    'performance',
    'View performance records'
),
(
    'performance.update',
    'performance',
    'Update performance records'
),


-- User Management
(
    'user.create',
    'users',
    'Create user accounts'
),
(
    'user.read',
    'users',
    'View user accounts'
),
(
    'user.update',
    'users',
    'Update user accounts'
),
(
    'user.disable',
    'users',
    'Disable user accounts'
),


-- Role Management
(
    'role.create',
    'roles',
    'Create roles'
),
(
    'role.read',
    'roles',
    'View roles'
),
(
    'role.update',
    'roles',
    'Update roles'
),
(
    'role.assign',
    'roles',
    'Assign roles to users'
),


-- Reports
(
    'report.read',
    'reports',
    'View system reports'
)

ON CONFLICT (name)
DO UPDATE SET
    module = EXCLUDED.module,
    description = EXCLUDED.description;


-- =====================================================
-- 3. SUPER ADMIN ROLE PERMISSIONS
-- SUPER_ADMIN receives every available permission.
-- =====================================================

INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'SUPER_ADMIN'

ON CONFLICT (role_id, permission_id)
DO NOTHING;


-- =====================================================
-- 4. HR ADMIN ROLE PERMISSIONS
-- =====================================================

INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
JOIN permissions p
    ON p.name IN (
        -- Organization
        'department.create',
        'department.read',
        'department.update',
        'designation.create',
        'designation.read',
        'designation.update',
        'job_position.create',
        'job_position.read',
        'job_position.update',

        -- Employees
        'employee.create',
        'employee.read',
        'employee.update',
        'employee.status.update',

        -- Attendance
        'attendance.read',
        'attendance.update',

        -- Leave
        'leave.read',
        'leave.approve',
        'leave.reject',

        -- Payroll
        'payroll.read',
        'payroll.create',
        'payroll.calculate',
        'payroll.review',
        'payroll.approve',
        'payroll.finalize',
        'payroll.pay',

        -- Recruitment
        'recruitment.create',
        'recruitment.read',
        'recruitment.update',

        -- Performance
        'performance.create',
        'performance.read',
        'performance.update',

        -- Users
        'user.create',
        'user.read',
        'user.update',
        'user.disable',

        -- Roles
        'role.read',
        'role.assign',

        -- Reports
        'report.read'
    )
WHERE r.name = 'HR_ADMIN'

ON CONFLICT (role_id, permission_id)
DO NOTHING;


-- =====================================================
-- 5. HR ROLE PERMISSIONS
-- =====================================================

INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
JOIN permissions p
    ON p.name IN (
        -- Organization
        'department.read',
        'designation.read',
        'job_position.read',

        -- Employees
        'employee.create',
        'employee.read',
        'employee.update',

        -- Attendance
        'attendance.read',
        'attendance.update',

        -- Leave
        'leave.read',
        'leave.approve',
        'leave.reject',

        -- Payroll
        'payroll.read',

        -- Recruitment
        'recruitment.create',
        'recruitment.read',
        'recruitment.update',

        -- Performance
        'performance.create',
        'performance.read',
        'performance.update',

        -- Users
        'user.read',

        -- Reports
        'report.read'
    )
WHERE r.name = 'HR'

ON CONFLICT (role_id, permission_id)
DO NOTHING;


-- =====================================================
-- 6. MANAGER ROLE PERMISSIONS
-- =====================================================

INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
JOIN permissions p
    ON p.name IN (
        -- Organization
        'department.read',
        'designation.read',
        'job_position.read',

        -- Employees
        'employee.read',

        -- Attendance
        'attendance.read',

        -- Leave
        'leave.read',
        'leave.approve',
        'leave.reject',

        -- Performance
        'performance.create',
        'performance.read',
        'performance.update',

        -- Reports
        'report.read'
    )
WHERE r.name = 'MANAGER'

ON CONFLICT (role_id, permission_id)
DO NOTHING;


-- =====================================================
-- 7. EMPLOYEE ROLE PERMISSIONS
-- =====================================================

INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
JOIN permissions p
    ON p.name IN (
        -- Organization
        'department.read',
        'designation.read',
        'job_position.read',

        -- Attendance
        'attendance.punch',
        'attendance.read',

        -- Leave
        'leave.apply',
        'leave.read',

        -- Payroll
        'payroll.read',

        -- Performance
        'performance.read'
    )
WHERE r.name = 'EMPLOYEE'

ON CONFLICT (role_id, permission_id)
DO NOTHING;


COMMIT;


-- =====================================================
-- END OF SEED
-- =====================================================
