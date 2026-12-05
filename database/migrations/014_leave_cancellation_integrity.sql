-- Preserve who cancelled approved leave and prevent duplicate reversals.
ALTER TABLE leave_applications
    ADD COLUMN IF NOT EXISTS cancelled_by_user_id UUID
        REFERENCES users(id) ON DELETE RESTRICT,
    ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS uq_leave_reversal_per_application
    ON leave_balance_transactions (leave_application_id, transaction_type)
    WHERE transaction_type = 'REVERSAL'
      AND leave_application_id IS NOT NULL;
