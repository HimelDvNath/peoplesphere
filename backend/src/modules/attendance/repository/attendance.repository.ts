
import { pool } from "../../../config/database.js";

import type {
  AttendancePunch,
  AttendancePunchFilters,
  CreateAttendancePunchInput,
} from "../types/attendance.types.js";

import type {
  EmployeeAccessContext,
} from "../../../global/authorization/employee-access.js";

// =========================================================
// Types
// =========================================================

export type CreateAttendancePunchResult =
  | {
      status: "CREATED";
      punch: AttendancePunch;
    }
  | {
      status: "DUPLICATE";
      punch: AttendancePunch;
    }
  | {
      status: "IDEMPOTENCY_CONFLICT";
      punch: AttendancePunch;
    }
  | {
      status: "EMPLOYEE_NOT_FOUND";
    }
  | {
      status: "NO_ACTIVE_EMPLOYMENT";
    }
  | {
      status: "INVALID_SEQUENCE";
      expected: "IN" | "OUT";
      latestPunch: AttendancePunch | null;
    };

export interface AttendancePunchListResult {
  punches: AttendancePunch[];
  total: number;
}

// =========================================================
// Shared select
// =========================================================

const PUNCH_SELECT = `
  SELECT
    p.id,
    p.employee_id,
    p.punched_by_user_id,
    p.punch_type,
    p.punch_source,
    p.idempotency_key,
    p.punched_at,
    p.created_at
  FROM attendance_punches p
`;

// =========================================================
// Create attendance punch
// =========================================================

export const createAttendancePunch = async (
  employeeId: string,
  userId: string,
  data: CreateAttendancePunchInput
): Promise<CreateAttendancePunchResult> => {
  const client = await pool.connect();

  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // Lock employee row to prevent concurrent punch sequence conflicts.
    const employeeResult = await client.query<{ id: string }>(
      `
        SELECT id
        FROM employees
        WHERE id = $1
        FOR UPDATE
      `,
      [employeeId]
    );

    if (employeeResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return {
        status: "EMPLOYEE_NOT_FOUND",
      };
    }

    // Check idempotency before validating punch sequence.
    const existingResult = await client.query<AttendancePunch>(
      `
        ${PUNCH_SELECT}
        WHERE p.employee_id = $1
          AND p.idempotency_key = $2
        LIMIT 1
      `,
      [employeeId, data.idempotency_key]
    );

    const existingPunch = existingResult.rows[0];

    if (existingPunch) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      if (existingPunch.punch_type === data.punch_type) {
        return {
          status: "DUPLICATE",
          punch: existingPunch,
        };
      }

      return {
        status: "IDEMPOTENCY_CONFLICT",
        punch: existingPunch,
      };
    }

    // Employee must have an active or probation employment.
    const employmentResult = await client.query<{ id: string }>(
      `
        SELECT id
        FROM employee_employments
        WHERE employee_id = $1
          AND employment_status IN ('PROBATION', 'ACTIVE')
        LIMIT 1
      `,
      [employeeId]
    );

    if (employmentResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return {
        status: "NO_ACTIVE_EMPLOYMENT",
      };
    }

    // Get the latest punch for the current Dhaka calendar day.
    // A missing OUT from a previous day does not block a new day's IN.
    const latestResult = await client.query<AttendancePunch>(
      `
        ${PUNCH_SELECT}
        WHERE p.employee_id = $1
          AND p.punched_at >= (
            date_trunc(
              'day',
              clock_timestamp() AT TIME ZONE 'Asia/Dhaka'
            ) AT TIME ZONE 'Asia/Dhaka'
          )
        ORDER BY p.punched_at DESC, p.id DESC
        LIMIT 1
      `,
      [employeeId]
    );

    const latestPunch = latestResult.rows[0] ?? null;

    const expectedPunchType: "IN" | "OUT" =
      latestPunch?.punch_type === "IN" ? "OUT" : "IN";

    if (data.punch_type !== expectedPunchType) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return {
        status: "INVALID_SEQUENCE",
        expected: expectedPunchType,
        latestPunch,
      };
    }

    // Insert punch. Database trigger supplies server timestamps
    // and validates the logged-in user against the employee.
    const insertResult = await client.query<AttendancePunch>(
      `
        INSERT INTO attendance_punches (
          employee_id,
          punched_by_user_id,
          punch_type,
          punch_source,
          idempotency_key
        )
        VALUES ($1, $2, $3, 'WEB', $4)
        RETURNING
          id,
          employee_id,
          punched_by_user_id,
          punch_type,
          punch_source,
          idempotency_key,
          punched_at,
          created_at
      `,
      [
        employeeId,
        userId,
        data.punch_type,
        data.idempotency_key,
      ]
    );

    const punch = insertResult.rows[0];

    if (!punch) {
      throw new Error("Attendance punch could not be created");
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return {
      status: "CREATED",
      punch,
    };
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Preserve the original database error.
      }
    }

    throw error;
  } finally {
    client.release();
  }
};

// =========================================================
// Find attendance punch by ID with access scope
// =========================================================

export const findAttendancePunchById = async (
  id: string,
  access: EmployeeAccessContext
): Promise<AttendancePunch | null> => {
  const values: unknown[] = [id];
  const conditions = ["p.id = $1"];

  if (access.scope === "SELF") {
    values.push(access.employeeId);
    conditions.push(`p.employee_id = $${values.length}`);
  }

  if (access.scope === "TEAM") {
    values.push(access.employeeId);

    conditions.push(`
      EXISTS (
        SELECT 1
        FROM employee_employments ee
        WHERE ee.employee_id = p.employee_id
          AND ee.reporting_manager_id = $${values.length}
          AND ee.employment_status IN ('PROBATION', 'ACTIVE')
      )
    `);
  }

  const result = await pool.query<AttendancePunch>(
    `
      ${PUNCH_SELECT}
      WHERE ${conditions.join(" AND ")}
      LIMIT 1
    `,
    values
  );

  return result.rows[0] ?? null;
};

// =========================================================
// Find attendance punches with filters and access scope
// =========================================================

export const findAttendancePunches = async (
  limit: number,
  offset: number,
  filters: AttendancePunchFilters,
  access: EmployeeAccessContext
): Promise<AttendancePunchListResult> => {
  const conditions: string[] = [];
  const values: unknown[] = [];

  const addCondition = (
    sql: (parameter: string) => string,
    value: unknown
  ) => {
    values.push(value);
    conditions.push(sql(`$${values.length}`));
  };

  // Data-level access scope.
  if (access.scope === "SELF") {
    addCondition(
      (parameter) => `p.employee_id = ${parameter}`,
      access.employeeId
    );
  }

  if (access.scope === "TEAM") {
    addCondition(
      (parameter) => `
        EXISTS (
          SELECT 1
          FROM employee_employments ee
          WHERE ee.employee_id = p.employee_id
            AND ee.reporting_manager_id = ${parameter}
            AND ee.employment_status IN ('PROBATION', 'ACTIVE')
        )
      `,
      access.employeeId
    );
  }

  // Optional filters.
  if (filters.employee_id !== undefined) {
    addCondition(
      (parameter) => `p.employee_id = ${parameter}`,
      filters.employee_id
    );
  }

  if (filters.punch_type !== undefined) {
    addCondition(
      (parameter) => `p.punch_type = ${parameter}`,
      filters.punch_type
    );
  }

  if (filters.from !== undefined) {
    addCondition(
      (parameter) => `p.punched_at >= ${parameter}::timestamptz`,
      filters.from
    );
  }

  if (filters.to !== undefined) {
    addCondition(
      (parameter) => `p.punched_at < ${parameter}::timestamptz`,
      filters.to
    );
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

  // Count query.
  const countResult = await pool.query<{ total: string }>(
    `
      SELECT COUNT(*)::text AS total
      FROM attendance_punches p
      ${whereClause}
    `,
    values
  );

  const total = Number(countResult.rows[0]?.total ?? 0);

  // Paginated data query.
  const dataValues = [...values];

  dataValues.push(limit);
  const limitParameter = `$${dataValues.length}`;

  dataValues.push(offset);
  const offsetParameter = `$${dataValues.length}`;

  const dataResult = await pool.query<AttendancePunch>(
    `
      ${PUNCH_SELECT}
      ${whereClause}
      ORDER BY p.punched_at DESC, p.id DESC
      LIMIT ${limitParameter}
      OFFSET ${offsetParameter}
    `,
    dataValues
  );

  return {
    punches: dataResult.rows,
    total,
  };
};

// =========================================================
// Find latest punch for an employee
// =========================================================

export const findLatestAttendancePunch = async (
  employeeId: string
): Promise<AttendancePunch | null> => {
  const result = await pool.query<AttendancePunch>(
    `
      ${PUNCH_SELECT}
      WHERE p.employee_id = $1
      ORDER BY p.punched_at DESC, p.id DESC
      LIMIT 1
    `,
    [employeeId]
  );

  return result.rows[0] ?? null;
};
