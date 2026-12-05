
BEGIN;

INSERT INTO permissions (name, module, description)
VALUES
    ('holiday.create', 'HOLIDAY', 'Create company holidays'),
    ('holiday.read', 'HOLIDAY', 'View company holidays'),
    ('holiday.update', 'HOLIDAY', 'Update company holidays'),
    ('holiday.delete', 'HOLIDAY', 'Delete company holidays'),
    ('calendar.read', 'HOLIDAY', 'View company calendar'),
    ('weekly_off.read', 'HOLIDAY', 'View weekly off days'),
    ('weekly_off.update', 'HOLIDAY', 'Configure weekly off days')
ON CONFLICT (name) DO NOTHING;

-- SUPER_ADMIN and HR_ADMIN
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('SUPER_ADMIN', 'HR_ADMIN')
  AND p.name IN (
    'holiday.create',
    'holiday.read',
    'holiday.update',
    'holiday.delete',
    'calendar.read',
    'weekly_off.read',
    'weekly_off.update'
  )
ON CONFLICT DO NOTHING;

-- HR
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'HR'
  AND p.name IN (
    'holiday.create',
    'holiday.read',
    'holiday.update',
    'holiday.delete',
    'calendar.read',
    'weekly_off.read',
    'weekly_off.update'
  )
ON CONFLICT DO NOTHING;

-- MANAGER and EMPLOYEE
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('MANAGER', 'EMPLOYEE')
  AND p.name IN (
    'holiday.read',
    'calendar.read',
    'weekly_off.read'
  )
ON CONFLICT DO NOTHING;

COMMIT;
