
-- =========================================================
-- 007 - Attendance Management Permissions
-- =========================================================

INSERT INTO permissions (
    name,
    module,
    description
)
VALUES
(
    'attendance.punch',
    'attendance',
    'Create personal attendance punches'
),
(
    'attendance.read',
    'attendance',
    'Read attendance punch records within assigned data scope'
)
ON CONFLICT (name) DO NOTHING;


-- Assign attendance permissions to all system roles.
-- Actual record visibility is restricted by employee access scope.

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
    'SUPER_ADMIN',
    'HR_ADMIN',
    'HR',
    'MANAGER',
    'EMPLOYEE'
)
AND p.name IN (
    'attendance.punch',
    'attendance.read'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;
