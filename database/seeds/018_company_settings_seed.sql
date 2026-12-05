
BEGIN;

INSERT INTO company_settings
    (setting_key, category, setting_value, description, is_editable)
VALUES
(
    'company.profile',
    'COMPANY',
    '{
      "company_name": "PeopleSphere",
      "legal_name": "",
      "email": "",
      "phone": "",
      "website": "",
      "address": "",
      "registration_number": "",
      "tax_identification_number": ""
    }'::jsonb,
    'Basic company profile information',
    TRUE
),
(
    'company.working_hours',
    'WORKING_HOURS',
    '{
      "start_time": "09:00",
      "end_time": "18:00",
      "break_start_time": "13:00",
      "break_end_time": "14:00",
      "working_days": [0, 1, 2, 3, 4]
    }'::jsonb,
    'Company standard working hours. Day values: Sunday=0 through Saturday=6',
    TRUE
),
(
    'company.timezone',
    'GENERAL',
    '{"timezone": "Asia/Dhaka"}'::jsonb,
    'Company default timezone',
    TRUE
),
(
    'company.policies',
    'POLICIES',
    '{
      "attendance_policy": "",
      "leave_policy": "",
      "remote_work_policy": "",
      "probation_policy": "",
      "notice_period_policy": "",
      "general_policy": ""
    }'::jsonb,
    'General HR policies and guidelines',
    TRUE
)
ON CONFLICT (setting_key) DO NOTHING;

COMMIT;
