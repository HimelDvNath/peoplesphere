
BEGIN;

INSERT INTO permissions (
    name,
    module,
    description
)
VALUES (
    'dashboard.read',
    'DASHBOARD',
    'View role-based dashboard data'
)
ON CONFLICT (name) DO NOTHING;

-- All supported roles can access their permitted dashboard scope.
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
AND p.name = 'dashboard.read'
ON CONFLICT DO NOTHING;

COMMIT;
