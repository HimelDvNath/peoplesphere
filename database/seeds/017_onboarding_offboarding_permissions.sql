
BEGIN;

INSERT INTO permissions (name, module, description)
VALUES
    ('onboarding.create', 'ONBOARDING', 'Create employee onboarding records'),
    ('onboarding.read', 'ONBOARDING', 'View onboarding records'),
    ('onboarding.update', 'ONBOARDING', 'Manage onboarding tasks'),
    ('onboarding.task.complete', 'ONBOARDING', 'Complete assigned onboarding tasks'),
    ('onboarding.task.verify', 'ONBOARDING', 'Verify completed onboarding tasks'),

    ('offboarding.request', 'OFFBOARDING', 'Submit an employee exit request'),
    ('offboarding.read', 'OFFBOARDING', 'View employee exit requests'),
    ('offboarding.approve', 'OFFBOARDING', 'Approve or reject exit requests'),
    ('offboarding.clearance.manage', 'OFFBOARDING', 'Manage departmental exit clearances'),
    ('offboarding.finalize', 'OFFBOARDING', 'Finalize employee offboarding')
ON CONFLICT (name) DO NOTHING;

-- HR/Admin: full onboarding and offboarding management
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('SUPER_ADMIN', 'HR_ADMIN', 'HR')
  AND p.name IN (
    'onboarding.create',
    'onboarding.read',
    'onboarding.update',
    'onboarding.task.verify',
    'offboarding.request',
    'offboarding.read',
    'offboarding.approve',
    'offboarding.clearance.manage',
    'offboarding.finalize'
  )
ON CONFLICT DO NOTHING;

-- Employee: view own onboarding, complete own tasks, submit/view exit request
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'EMPLOYEE'
  AND p.name IN (
    'onboarding.read',
    'onboarding.task.complete',
    'offboarding.request',
    'offboarding.read'
  )
ON CONFLICT DO NOTHING;

-- Manager: view team onboarding and exit requests
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'MANAGER'
  AND p.name IN (
    'onboarding.read',
    'offboarding.read'
  )
ON CONFLICT DO NOTHING;

COMMIT;
