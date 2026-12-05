
-- =========================================================
-- 009_payroll_management_permissions.sql
-- =========================================================

INSERT INTO permissions (
    name,
    module,
    description
)
VALUES
(
    'payroll.read',
    'payroll',
    'Read payroll runs and personal finalized payslips'
),
(
    'payroll.manage',
    'payroll',
    'Manage salary components, salary structures, assignments and settings'
),
(
    'payroll.process',
    'payroll',
    'Generate and cancel draft payroll runs'
),
(
    'payroll.approve',
    'payroll',
    'Finalize payroll runs'
)
ON CONFLICT (name) DO NOTHING;


-- Employee self-service payslips
INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN (
    'EMPLOYEE',
    'HR',
    'HR_ADMIN',
    'SUPER_ADMIN'
)
AND p.name = 'payroll.read'
ON CONFLICT (role_id, permission_id) DO NOTHING;


-- HR/Admin read access to payroll
INSERT INTO role_permissions (
    role_id,
    permission_id
)
SELECT
    r.id,
    p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN (
    'HR_ADMIN',
    'SUPER_ADMIN'
)
AND p.name IN (
    'payroll.manage',
    'payroll.process',
    'payroll.approve'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;
