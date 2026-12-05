INSERT INTO permissions (name, module, description)
VALUES
(
    'performance.read',
    'performance',
    'Read performance cycles, goals and reviews within assigned access scope'
),
(
    'performance.manage_cycles',
    'performance',
    'Create and manage performance cycles'
),
(
    'performance.manage_goals',
    'performance',
    'Create and manage employee performance goals'
),
(
    'performance.submit_self_assessment',
    'performance',
    'Submit personal performance self-assessment'
),
(
    'performance.submit_manager_assessment',
    'performance',
    'Submit performance assessment for reporting employees'
),
(
    'performance.finalize_reviews',
    'performance',
    'Finalize employee performance reviews'
)
ON CONFLICT (name) DO NOTHING;


-- HR and administrators
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('SUPER_ADMIN', 'HR_ADMIN', 'HR')
AND p.name IN (
    'performance.read',
    'performance.manage_cycles',
    'performance.manage_goals',
    'performance.submit_self_assessment',
    'performance.submit_manager_assessment',
    'performance.finalize_reviews'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;


-- Managers
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'MANAGER'
AND p.name IN (
    'performance.read',
    'performance.manage_goals',
    'performance.submit_self_assessment',
    'performance.submit_manager_assessment'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;


-- Employees
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'EMPLOYEE'
AND p.name IN (
    'performance.read',
    'performance.manage_goals',
    'performance.submit_self_assessment'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;