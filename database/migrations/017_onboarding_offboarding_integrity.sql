-- Prevent duplicate active workflows for the same employee.
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_onboarding_employee
    ON onboarding_records (employee_id)
    WHERE status = 'IN_PROGRESS';

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_exit_request_employee
    ON exit_requests (employee_id)
    WHERE status IN ('PENDING', 'APPROVED');
