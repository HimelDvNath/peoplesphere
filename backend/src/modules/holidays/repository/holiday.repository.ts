
import { pool } from "../../../config/database.js";

import type {
  CreateHolidayInput,
  HolidayFilters,
  UpdateHolidayInput,
  UpdateWeeklyOffDayInput,
} from "../types/holiday.types.js";

export async function createHoliday(
  input: CreateHolidayInput,
  userId: string
) {
  const query = `
    INSERT INTO holidays (
      name,
      description,
      holiday_type,
      start_date,
      end_date,
      created_by_user_id,
      updated_by_user_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6)
    RETURNING *
  `;

  const result = await pool.query(query, [
    input.name,
    input.description ?? null,
    input.holiday_type,
    input.start_date,
    input.end_date,
    userId,
  ]);

  return result.rows[0] ?? null;
}

export async function findHolidays(filters: HolidayFilters) {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (filters.search) {
    values.push(`%${filters.search}%`);
    conditions.push(
      `(name ILIKE $${values.length} OR description ILIKE $${values.length})`
    );
  }

  if (filters.holiday_type) {
    values.push(filters.holiday_type);
    conditions.push(`holiday_type = $${values.length}`);
  }

  if (filters.is_active !== undefined) {
    values.push(filters.is_active);
    conditions.push(`is_active = $${values.length}`);
  }

  if (filters.from_date) {
    values.push(filters.from_date);
    conditions.push(`end_date >= $${values.length}`);
  }

  if (filters.to_date) {
    values.push(filters.to_date);
    conditions.push(`start_date <= $${values.length}`);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const offset = (page - 1) * limit;

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM holidays ${whereClause}`,
    values
  );

  const dataResult = await pool.query(
    `
      SELECT *
      FROM holidays
      ${whereClause}
      ORDER BY start_date DESC, created_at DESC
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `,
    [...values, limit, offset]
  );

  const total = Number(countResult.rows[0]?.total ?? 0);

  return {
    data: dataResult.rows,
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  };
}

export async function findHolidayById(id: string) {
  const result = await pool.query(
    `SELECT * FROM holidays WHERE id = $1 LIMIT 1`,
    [id]
  );

  return result.rows[0] ?? null;
}

export async function updateHoliday(
  id: string,
  input: UpdateHolidayInput,
  userId: string
) {
  const fields: string[] = [];
  const values: unknown[] = [];

  const addField = (column: string, value: unknown) => {
    values.push(value);
    fields.push(`${column} = $${values.length}`);
  };

  if (input.name !== undefined) {
    addField("name", input.name);
  }

  if (input.description !== undefined) {
    addField("description", input.description);
  }

  if (input.holiday_type !== undefined) {
    addField("holiday_type", input.holiday_type);
  }

  if (input.start_date !== undefined) {
    addField("start_date", input.start_date);
  }

  if (input.end_date !== undefined) {
    addField("end_date", input.end_date);
  }

  if (input.is_active !== undefined) {
    addField("is_active", input.is_active);
  }

  if (fields.length === 0) {
    return findHolidayById(id);
  }

  values.push(userId);
  fields.push(`updated_by_user_id = $${values.length}`);

  values.push(id);

  const result = await pool.query(
    `
      UPDATE holidays
      SET ${fields.join(", ")}
      WHERE id = $${values.length}
      RETURNING *
    `,
    values
  );

  return result.rows[0] ?? null;
}

export async function deleteHoliday(id: string) {
  const result = await pool.query(
    `DELETE FROM holidays WHERE id = $1 RETURNING id`,
    [id]
  );

  return result.rows[0] ?? null;
}

export async function findWeeklyOffDays() {
  const result = await pool.query(
    `SELECT * FROM weekly_off_days ORDER BY day_of_week ASC`
  );

  return result.rows;
}

export async function updateWeeklyOffDay(
  input: UpdateWeeklyOffDayInput
) {
  const result = await pool.query(
    `
      INSERT INTO weekly_off_days (day_of_week, is_active)
      VALUES ($1, $2)
      ON CONFLICT (day_of_week)
      DO UPDATE SET is_active = EXCLUDED.is_active
      RETURNING *
    `,
    [input.day_of_week, input.is_active]
  );

  return result.rows[0] ?? null;
}

export async function findCalendarEvents(
  fromDate: string,
  toDate: string
) {
  const result = await pool.query(
    `
      WITH calendar_dates AS (
        SELECT generate_series(
          $1::date,
          $2::date,
          INTERVAL '1 day'
        )::date AS calendar_date
      )
      SELECT
        cd.calendar_date,
        COALESCE(
          json_agg(
            json_build_object(
              'id', h.id,
              'name', h.name,
              'holiday_type', h.holiday_type,
              'description', h.description
            )
          ) FILTER (WHERE h.id IS NOT NULL),
          '[]'::json
        ) AS holidays,
        EXISTS (
          SELECT 1
          FROM weekly_off_days wod
          WHERE wod.day_of_week =
            EXTRACT(DOW FROM cd.calendar_date)::int
            AND wod.is_active = TRUE
        ) AS is_weekly_off
      FROM calendar_dates cd
      LEFT JOIN holidays h
        ON cd.calendar_date BETWEEN h.start_date AND h.end_date
        AND h.is_active = TRUE
      GROUP BY cd.calendar_date
      ORDER BY cd.calendar_date ASC
    `,
    [fromDate, toDate]
  );

  return result.rows;
}

export async function findCalendarDate(date: string) {
  const result = await pool.query(
    `
      SELECT
        $1::date AS calendar_date,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', h.id,
                'name', h.name,
                'holiday_type', h.holiday_type
              )
            )
            FROM holidays h
            WHERE $1::date BETWEEN h.start_date AND h.end_date
              AND h.is_active = TRUE
          ),
          '[]'::json
        ) AS holidays,
        EXISTS (
          SELECT 1
          FROM weekly_off_days wod
          WHERE wod.day_of_week =
            EXTRACT(DOW FROM $1::date)::int
            AND wod.is_active = TRUE
        ) AS is_weekly_off
    `,
    [date]
  );

  return result.rows[0] ?? null;
}
