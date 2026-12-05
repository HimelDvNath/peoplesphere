
BEGIN;

INSERT INTO permissions (name, module, description)
VALUES
  ('role.create', 'ROLE', 'Create roles'),
  ('role.read', 'ROLE', 'View roles'),
  ('role.update', 'ROLE', 'Update roles'),
  ('role.delete', 'ROLE', 'Delete roles')
ON CONFLICT (name) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('SUPER_ADMIN', 'HR_ADMIN')
  AND p.name IN (
    'role.create',
    'role.read',
    'role.update',
    'role.delete'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'HR'
  AND p.name IN ('role.read')
ON CONFLICT (role_id, permission_id) DO NOTHING;

COMMIT;
