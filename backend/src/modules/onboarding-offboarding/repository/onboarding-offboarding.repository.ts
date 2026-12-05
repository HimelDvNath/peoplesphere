
import { pool } from "../../../config/database.js";
import type { PoolClient } from "pg";
import type {
  OnboardingFilters,
  ExitRequestFilters,
  CreateOnboardingInput,
  CreateOnboardingTaskInput,
  CreateExitRequestInput,
  ApproveExitInput,
  CreateClearanceInput,
  AuthActor,
} from "../types/onboarding-offboarding.types.js";

export async function createOnboarding(
  input: CreateOnboardingInput,
  actor: AuthActor,
) {
  const result = await pool.query(
    `INSERT INTO onboarding_records
      (employee_id, start_date, expected_completion_date, notes, created_by_user_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      input.employee_id,
      input.start_date,
      input.expected_completion_date ?? null,
      input.notes ?? null,
      actor.user_id,
    ],
  );

  return result.rows[0];
}

export async function findOnboardings(
  filters: OnboardingFilters,
  actor: AuthActor,
) {
  const values: unknown[] = [];
  const conditions: string[] = [];

  if (filters.employee_id) {
    values.push(filters.employee_id);
    conditions.push(`o.employee_id = $${values.length}`);
  }

  if (filters.status) {
    values.push(filters.status);
    conditions.push(`o.status = $${values.length}`);
  }

  if (actor.roles.includes("MANAGER")) {
    values.push(actor.employee_id);
    conditions.push(`
      EXISTS (
        SELECT 1
        FROM employee_employments le
        WHERE le.employee_id = o.employee_id
          AND le.reporting_manager_id = $${values.length}
          AND le.employment_status IN ('ACTIVE', 'PROBATION')
      )
    `);
  } else if (actor.roles.includes("EMPLOYEE")) {
    values.push(actor.employee_id);
    conditions.push(`o.employee_id = $${values.length}`);
  }

  const where = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM onboarding_records o
     ${where}`,
    values,
  );

  const offset = (filters.page - 1) * filters.limit;
  const listValues = [...values, filters.limit, offset];

  const result = await pool.query(
    `SELECT
        o.*,
        e.employee_code,
        e.first_name,
        e.last_name,
        (
          SELECT COUNT(*)::int
          FROM onboarding_tasks t
          WHERE t.onboarding_id = o.id
        ) AS total_tasks,
        (
          SELECT COUNT(*)::int
          FROM onboarding_tasks t
          WHERE t.onboarding_id = o.id
            AND t.status = 'VERIFIED'
        ) AS verified_tasks
     FROM onboarding_records o
     JOIN employees e ON e.id = o.employee_id
     ${where}
     ORDER BY o.created_at DESC
     LIMIT $${values.length + 1}
     OFFSET $${values.length + 2}`,
    listValues,
  );

  return {
    data: result.rows,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total: countResult.rows[0]?.total ?? 0,
      total_pages: Math.ceil(
        (countResult.rows[0]?.total ?? 0) / filters.limit,
      ),
    },
  };
}

export async function findOnboardingById(id: string) {
  const result = await pool.query(
    `SELECT o.*, e.employee_code, e.first_name, e.last_name
     FROM onboarding_records o
     JOIN employees e ON e.id = o.employee_id
     WHERE o.id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function findOnboardingTasks(onboardingId: string) {
  const result = await pool.query(
    `SELECT t.*, e.employee_code, e.first_name, e.last_name
     FROM onboarding_tasks t
     LEFT JOIN employees e ON e.id = t.assigned_to_employee_id
     WHERE t.onboarding_id = $1
     ORDER BY t.created_at ASC`,
    [onboardingId],
  );

  return result.rows;
}

export async function createOnboardingTask(
  onboardingId: string,
  input: CreateOnboardingTaskInput,
  actor: AuthActor,
) {
  const result = await pool.query(
    `INSERT INTO onboarding_tasks
      (onboarding_id, title, description, assigned_to_employee_id,
       due_date, created_by_user_id)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      onboardingId,
      input.title,
      input.description ?? null,
      input.assigned_to_employee_id ?? null,
      input.due_date ?? null,
      actor.user_id,
    ],
  );

  return result.rows[0];
}

export async function completeOnboardingTask(
  taskId: string,
  employeeId: string,
) {
  const result = await pool.query(
    `UPDATE onboarding_tasks t
     SET status = 'COMPLETED', completed_at = NOW()
     FROM onboarding_records o
     WHERE t.id = $1
       AND t.onboarding_id = o.id
       AND t.assigned_to_employee_id = $2
       AND t.status = 'PENDING'
       AND o.status = 'IN_PROGRESS'
     RETURNING t.*`,
    [taskId, employeeId],
  );

  return result.rows[0] ?? null;
}

export async function verifyOnboardingTask(
  taskId: string,
  userId: string,
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const taskResult = await client.query(
      `UPDATE onboarding_tasks
       SET status = 'VERIFIED',
           verified_at = NOW(),
           verified_by_user_id = $2
       WHERE id = $1 AND status = 'COMPLETED'
       RETURNING *`,
      [taskId, userId],
    );

    const task = taskResult.rows[0];

    if (!task) {
      await client.query("ROLLBACK");
      return null;
    }

    await updateOnboardingCompletion(client, task.onboarding_id);

    await client.query("COMMIT");
    return task;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function updateOnboardingCompletion(
  client: PoolClient,
  onboardingId: string,
) {
  await client.query(
    `UPDATE onboarding_records
     SET status = 'COMPLETED', completed_at = NOW()
     WHERE id = $1
       AND status = 'IN_PROGRESS'
       AND EXISTS (
         SELECT 1 FROM onboarding_tasks
         WHERE onboarding_id = $1
       )
       AND NOT EXISTS (
         SELECT 1 FROM onboarding_tasks
         WHERE onboarding_id = $1
           AND status NOT IN ('VERIFIED', 'CANCELLED')
       )`,
    [onboardingId],
  );
}

export async function createExitRequest(
  input: CreateExitRequestInput,
  employeeId: string,
  actor: AuthActor,
) {
  const result = await pool.query(
    `INSERT INTO exit_requests
      (employee_id, requested_by_user_id, exit_type, reason,
       requested_last_working_date)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      employeeId,
      actor.user_id,
      input.exit_type,
      input.reason,
      input.requested_last_working_date,
    ],
  );

  return result.rows[0];
}

export async function findExitRequests(
  filters: ExitRequestFilters,
  actor: AuthActor,
) {
  const values: unknown[] = [];
  const conditions: string[] = [];

  if (filters.employee_id) {
    values.push(filters.employee_id);
    conditions.push(`x.employee_id = $${values.length}`);
  }

  if (filters.status) {
    values.push(filters.status);
    conditions.push(`x.status = $${values.length}`);
  }

  if (filters.exit_type) {
    values.push(filters.exit_type);
    conditions.push(`x.exit_type = $${values.length}`);
  }

  if (actor.roles.includes("MANAGER")) {
    values.push(actor.employee_id);
    conditions.push(`
      EXISTS (
        SELECT 1 FROM employee_employments le
        WHERE le.employee_id = x.employee_id
          AND le.reporting_manager_id = $${values.length}
          AND le.employment_status IN ('ACTIVE', 'PROBATION')
      )
    `);
  } else if (actor.roles.includes("EMPLOYEE")) {
    values.push(actor.employee_id);
    conditions.push(`x.employee_id = $${values.length}`);
  }

  const where = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM exit_requests x ${where}`,
    values,
  );

  const offset = (filters.page - 1) * filters.limit;

  const result = await pool.query(
    `SELECT x.*, e.employee_code, e.first_name, e.last_name,
       (SELECT COUNT(*)::int FROM exit_clearances c
        WHERE c.exit_request_id = x.id) AS total_clearances,
       (SELECT COUNT(*)::int FROM exit_clearances c
        WHERE c.exit_request_id = x.id
          AND c.status IN ('CLEARED', 'NOT_APPLICABLE')) AS completed_clearances
     FROM exit_requests x
     JOIN employees e ON e.id = x.employee_id
     ${where}
     ORDER BY x.created_at DESC
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, filters.limit, offset],
  );

  return {
    data: result.rows,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total: countResult.rows[0]?.total ?? 0,
      total_pages: Math.ceil(
        (countResult.rows[0]?.total ?? 0) / filters.limit,
      ),
    },
  };
}

export async function findExitRequestById(id: string) {
  const result = await pool.query(
    `SELECT x.*, e.employee_code, e.first_name, e.last_name
     FROM exit_requests x
     JOIN employees e ON e.id = x.employee_id
     WHERE x.id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function findExitClearances(exitRequestId: string) {
  const result = await pool.query(
    `SELECT * FROM exit_clearances
     WHERE exit_request_id = $1
     ORDER BY department_name ASC`,
    [exitRequestId],
  );

  return result.rows;
}

export async function approveExitRequest(
  id: string,
  input: ApproveExitInput,
  userId: string,
) {
  const result = await pool.query(
    `UPDATE exit_requests
     SET status = 'APPROVED',
         approved_last_working_date = $2,
         hr_remarks = $3,
         approved_by_user_id = $4,
         approved_at = NOW()
     WHERE id = $1 AND status = 'PENDING'
     RETURNING *`,
    [id, input.approved_last_working_date, input.hr_remarks ?? null, userId],
  );

  return result.rows[0] ?? null;
}

export async function rejectExitRequest(
  id: string,
  remarks: string,
  userId: string,
) {
  const result = await pool.query(
    `UPDATE exit_requests
     SET status = 'REJECTED',
         hr_remarks = $2,
         approved_by_user_id = $3,
         approved_at = NOW()
     WHERE id = $1 AND status = 'PENDING'
     RETURNING *`,
    [id, remarks, userId],
  );

  return result.rows[0] ?? null;
}

export async function createExitClearance(
  exitRequestId: string,
  input: CreateClearanceInput,
  actor: AuthActor,
) {
  const result = await pool.query(
    `INSERT INTO exit_clearances
      (exit_request_id, department_name, clearance_note, created_by_user_id)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [
      exitRequestId,
      input.department_name,
      input.clearance_note ?? null,
      actor.user_id,
    ],
  );

  return result.rows[0];
}

export async function completeExitClearance(
  clearanceId: string,
  userId: string,
) {
  const result = await pool.query(
    `UPDATE exit_clearances c
     SET status = 'CLEARED',
         cleared_by_user_id = $2,
         cleared_at = NOW()
     FROM exit_requests x
     WHERE c.id = $1
       AND c.exit_request_id = x.id
       AND x.status = 'APPROVED'
       AND c.status = 'PENDING'
     RETURNING c.*`,
    [clearanceId, userId],
  );

  return result.rows[0] ?? null;
}

export async function finalizeExitRequest(
  id: string,
  userId: string,
  employmentStatus: "RESIGNED" | "TERMINATED",
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const requestResult = await client.query(
      `SELECT * FROM exit_requests WHERE id = $1 FOR UPDATE`,
      [id],
    );

    const request = requestResult.rows[0];

    if (!request || request.status !== "APPROVED") {
      await client.query("ROLLBACK");
      return null;
    }

    const clearanceResult = await client.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (
                WHERE status IN ('CLEARED', 'NOT_APPLICABLE')
              )::int AS completed
       FROM exit_clearances
       WHERE exit_request_id = $1`,
      [id],
    );

    const total = clearanceResult.rows[0]?.total ?? 0;
    const completed = clearanceResult.rows[0]?.completed ?? 0;

    if (total === 0 || total !== completed) {
      await client.query("ROLLBACK");
      throw Object.assign(
        new Error("All departmental clearances must be completed first"),
        { statusCode: 400 },
      );
    }

    const employmentResult = await client.query(
      `UPDATE employee_employments
       SET employment_status = $2
       WHERE id = (
         SELECT id FROM employee_employments
         WHERE employee_id = $1
           AND employment_status IN ('ACTIVE', 'PROBATION')
         ORDER BY joining_date DESC, created_at DESC
         LIMIT 1
         FOR UPDATE
       )
       RETURNING id`,
      [request.employee_id, employmentStatus],
    );

    if (employmentResult.rowCount !== 1) {
      await client.query("ROLLBACK");
      throw Object.assign(
        new Error("No active employment record found for this employee"),
        { statusCode: 400 },
      );
    }

    await client.query(
      `UPDATE users
       SET account_status = 'DISABLED'
       WHERE employee_id = $1`,
      [request.employee_id],
    );

    await client.query(
      `UPDATE user_sessions
       SET revoked_at = NOW()
       WHERE user_id = (
         SELECT id FROM users WHERE employee_id = $1
       )
       AND revoked_at IS NULL`,
      [request.employee_id],
    );

    const updateResult = await client.query(
      `UPDATE exit_requests
       SET status = 'COMPLETED',
           finalized_by_user_id = $2,
           finalized_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, userId],
    );

    await client.query("COMMIT");
    return updateResult.rows[0] ?? null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
