
BEGIN;

INSERT INTO permissions (
    name,
    module,
    description
)
VALUES (
    'report.read',
    'REPORT',
    'View employee and organization reports'
)
ON CONFLICT (name) DO NOTHING;

-- HR/Admin can access company-wide reports.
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
    'MANAGER'
)
AND p.name = 'report.read'
ON CONFLICT DO NOTHING;

COMMIT;
