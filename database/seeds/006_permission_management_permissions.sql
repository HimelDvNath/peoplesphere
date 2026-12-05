
BEGIN;

INSERT INTO permissions (name, module, description)
VALUES
  (
    'permission.read',
    'PERMISSION',
    'View permissions and role permissions'
  ),
  (
    'permission.manage',
    'PERMISSION',
    'Create, update and delete permissions'
  ),
  (
    'permission.assign',
    'PERMISSION',
    'Assign and remove permissions from roles'
  )
ON CONFLICT (name) DO NOTHING;

-- SUPER_ADMIN gets all permission management access.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'SUPER_ADMIN'
  AND p.name IN (
    'permission.read',
    'permission.manage',
    'permission.assign'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- HR_ADMIN can view permissions but cannot modify or assign them.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'HR_ADMIN'
  AND p.name = 'permission.read'
ON CONFLICT (role_id, permission_id) DO NOTHING;

COMMIT;
