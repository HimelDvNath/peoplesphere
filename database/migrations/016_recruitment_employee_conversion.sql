-- Link a hired application to the employee created from its accepted offer.
ALTER TABLE job_applications
    ADD COLUMN IF NOT EXISTS employee_id UUID
        REFERENCES employees(id) ON DELETE RESTRICT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_job_application_employee
    ON job_applications(employee_id)
    WHERE employee_id IS NOT NULL;
