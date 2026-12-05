
BEGIN;

CREATE TABLE IF NOT EXISTS holidays (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    description TEXT,
    holiday_type VARCHAR(30) NOT NULL
        CHECK (holiday_type IN (
            'PUBLIC',
            'COMPANY',
            'OPTIONAL',
            'SPECIAL'
        )),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by_user_id UUID,
    updated_by_user_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT holidays_date_check
        CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_holidays_date_range
ON holidays (start_date, end_date);

CREATE INDEX IF NOT EXISTS idx_holidays_active
ON holidays (is_active);

CREATE TABLE IF NOT EXISTS weekly_off_days (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    day_of_week SMALLINT NOT NULL
        CHECK (day_of_week BETWEEN 0 AND 6),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT weekly_off_days_unique
        UNIQUE (day_of_week)
);

-- PostgreSQL DOW:
-- 0 Sunday, 1 Monday, ..., 5 Friday, 6 Saturday

INSERT INTO weekly_off_days (day_of_week)
VALUES (5), (6)
ON CONFLICT (day_of_week) DO NOTHING;

CREATE OR REPLACE FUNCTION update_holiday_calendar_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_holidays_updated_at ON holidays;

CREATE TRIGGER trg_holidays_updated_at
BEFORE UPDATE ON holidays
FOR EACH ROW
EXECUTE FUNCTION update_holiday_calendar_updated_at();

DROP TRIGGER IF EXISTS trg_weekly_off_days_updated_at
ON weekly_off_days;

CREATE TRIGGER trg_weekly_off_days_updated_at
BEFORE UPDATE ON weekly_off_days
FOR EACH ROW
EXECUTE FUNCTION update_holiday_calendar_updated_at();

COMMIT;
