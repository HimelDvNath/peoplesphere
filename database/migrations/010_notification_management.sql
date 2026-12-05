
BEGIN;

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    recipient_user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    actor_user_id UUID
        REFERENCES users(id) ON DELETE SET NULL,

    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,

    notification_type VARCHAR(30) NOT NULL DEFAULT 'GENERAL'
        CHECK (
            notification_type IN (
                'GENERAL',
                'SYSTEM',
                'LEAVE',
                'ATTENDANCE',
                'PAYROLL',
                'RECRUITMENT',
                'PERFORMANCE'
            )
        ),

    action_url VARCHAR(500),

    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

    read_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_created
ON notifications (recipient_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_unread
ON notifications (recipient_user_id, created_at DESC)
WHERE read_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_type
ON notifications (notification_type);

COMMIT;
