
BEGIN;

INSERT INTO permissions (name, module, description)
VALUES
    (
        'company_settings.read',
        'COMPANY_SETTINGS',
        'View company settings'
    ),
    (
        'company_settings.update',
        'COMPANY_SETTINGS',
        'Update company settings'
    )
ON CONFLICT (name) DO NOTHING;

-- Super Admin and HR Admin: read + update
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('SUPER_ADMIN', 'HR_ADMIN')
  AND p.name IN (
      'company_settings.read',
      'company_settings.update'
  )
ON CONFLICT DO NOTHING;

-- HR: read-only
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'HR'
  AND p.name = 'company_settings.read'
ON CONFLICT DO NOTHING;

COMMIT;
