INSERT INTO permissions (name, module, description)
VALUES
  ('job_position.create', 'JOB_POSITION', 'Create job positions'),
  ('job_position.read', 'JOB_POSITION', 'View job positions'),
  ('job_position.update', 'JOB_POSITION', 'Update job positions'),
  ('job_position.delete', 'JOB_POSITION', 'Delete job positions')
ON CONFLICT (name) DO NOTHING;


-- SUPER_ADMIN, HR_ADMIN and HR receive full access.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('SUPER_ADMIN', 'HR_ADMIN', 'HR')
  AND p.name IN (
    'job_position.create',
    'job_position.read',
    'job_position.update',
    'job_position.delete'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;


-- MANAGER can view job positions.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'MANAGER'
  AND p.name = 'job_position.read'
ON CONFLICT (role_id, permission_id) DO NOTHING;