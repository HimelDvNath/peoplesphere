
-- =========================================================
-- 008_leave_management_permissions.sql
-- =========================================================

INSERT INTO permissions (
    name,
    module,
    description
)
VALUES
(
    'leave.read',
    'leave',
    'Read leave types, balances and applications within assigned scope'
),
(
    'leave.apply',
    'leave',
    'Apply for personal leave'
),
(
    'leave.cancel',
    'leave',
    'Cancel own pending leave application'
),
(
    'leave.manage_types',
    'leave',
    'Create, read and update leave types'
),
(
    'leave.allocate',
    'leave',
    'Allocate employee leave balances'
),
(
    'leave.review',
    'leave',
    'Approve or reject employee leave applications'
)
ON CONFLICT (name) DO NOTHING;


-- Employee and manager access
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
    'MANAGER',
    'HR',
    'HR_ADMIN'
)
AND p.name IN (
    'leave.read',
    'leave.apply',
    'leave.cancel'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;


-- HR-only management permissions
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
    'HR',
    'HR_ADMIN'
)
AND p.name IN (
    'leave.manage_types',
    'leave.allocate',
    'leave.review'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;
