
INSERT INTO permissions (name, module, description)
VALUES
(
    'recruitment.read',
    'recruitment',
    'Read recruitment records'
),
(
    'recruitment.manage_requisitions',
    'recruitment',
    'Create and manage job requisitions'
),
(
    'recruitment.approve_requisitions',
    'recruitment',
    'Approve or reject job requisitions'
),
(
    'recruitment.manage_candidates',
    'recruitment',
    'Manage candidate profiles'
),
(
    'recruitment.manage_applications',
    'recruitment',
    'Manage job applications'
),
(
    'recruitment.manage_interviews',
    'recruitment',
    'Schedule interviews and manage feedback'
),
(
    'recruitment.manage_offers',
    'recruitment',
    'Create and manage job offers'
)
ON CONFLICT (name) DO NOTHING;

-- HR and HR Admin: recruitment operations
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('HR', 'HR_ADMIN', 'SUPER_ADMIN')
AND p.name IN (
    'recruitment.read',
    'recruitment.manage_requisitions',
    'recruitment.approve_requisitions',
    'recruitment.manage_candidates',
    'recruitment.manage_applications',
    'recruitment.manage_interviews',
    'recruitment.manage_offers'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Manager: read recruitment and participate in interviews
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'MANAGER'
AND p.name IN (
    'recruitment.read',
    'recruitment.manage_interviews'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;
