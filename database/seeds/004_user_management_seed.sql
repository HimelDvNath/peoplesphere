
INSERT INTO permissions (name, module, description)
VALUES
  ('user.create', 'USER', 'Create user accounts'),
  ('user.read', 'USER', 'View user accounts'),
  ('user.update', 'USER', 'Update user accounts'),
  ('user.reset_password', 'USER', 'Reset user passwords'),
  ('user.assign_roles', 'USER', 'Assign roles to users')
ON CONFLICT (name) DO NOTHING;


-- SUPER_ADMIN receives all user-management permissions.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'SUPER_ADMIN'
  AND p.name IN (
    'user.create',
    'user.read',
    'user.update',
    'user.reset_password',
    'user.assign_roles'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;


-- HR_ADMIN receives all user-management permissions.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'HR_ADMIN'
  AND p.name IN (
    'user.create',
    'user.read',
    'user.update',
    'user.reset_password',
    'user.assign_roles'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;


-- HR can create, view, update and reset passwords.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'HR'
  AND p.name IN (
    'user.create',
    'user.read',
    'user.update',
    'user.reset_password'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;
