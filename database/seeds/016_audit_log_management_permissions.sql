
BEGIN;

INSERT INTO permissions (
    name,
    module,
    description
)
VALUES (
    'audit_log.read',
    'AUDIT_LOG',
    'View immutable system audit logs'
)
ON CONFLICT (name) DO NOTHING;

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
    'HR_ADMIN'
)
AND p.name = 'audit_log.read'
ON CONFLICT DO NOTHING;

COMMIT;
