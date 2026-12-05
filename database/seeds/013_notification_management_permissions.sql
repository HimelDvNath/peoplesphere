
BEGIN;

INSERT INTO permissions (name, module, description)
VALUES
    ('notification.create', 'NOTIFICATION', 'Send notifications to users'),
    ('notification.read', 'NOTIFICATION', 'View own notifications')
ON CONFLICT (name) DO NOTHING;

-- SUPER_ADMIN, HR_ADMIN and HR can create and view notifications.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('SUPER_ADMIN', 'HR_ADMIN', 'HR')
  AND p.name IN (
    'notification.create',
    'notification.read'
  )
ON CONFLICT DO NOTHING;

-- MANAGER and EMPLOYEE can view their own notifications.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('MANAGER', 'EMPLOYEE')
  AND p.name = 'notification.read'
ON CONFLICT DO NOTHING;

COMMIT;
