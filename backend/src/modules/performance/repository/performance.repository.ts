import type { PoolClient } from "pg";
import { pool } from "../../../config/database.js";
import type {
  CreatePerformanceCycleInput,
  CreatePerformanceGoalInput,
  UpdatePerformanceGoalInput,
  SubmitSelfAssessmentInput,
  SubmitManagerAssessmentInput,
  FinalizePerformanceReviewInput,
  PerformanceCycleStatus,
  PerformanceGoalStatus,
  PerformanceReviewStatus,
} from "../types/performance.types.js";

export interface PerformanceAccess {
  scope: "ALL" | "TEAM" | "SELF";
  employee_id: string;
}

async function withTransaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Preserve the original error.
    }
    throw error;
  } finally {
    client.release();
  }
}

function pagination(page: number, limit: number) {
  return {
    limit,
    offset: (page - 1) * limit,
  };
}

function addScopeCondition(
  conditions: string[],
  values: unknown[],
  alias: string,
  access: PerformanceAccess
) {
  if (access.scope === "SELF") {
    values.push(access.employee_id);
    conditions.push(`${alias}.employee_id = $${values.length}`);
  } else if (access.scope === "TEAM") {
    values.push(access.employee_id);
    conditions.push(`
      EXISTS (
        SELECT 1
        FROM employee_employments ee
        WHERE ee.employee_id = ${alias}.employee_id
          AND ee.reporting_manager_id = $${values.length}
          AND ee.employment_status IN ('PROBATION', 'ACTIVE')
      )
    `);
  }
}

// =========================================================
// PERFORMANCE CYCLES
// =========================================================

export async function createPerformanceCycle(
  input: CreatePerformanceCycleInput,
  userId: string
) {
  const result = await pool.query(
    `INSERT INTO performance_cycles (
       name,
       description,
       start_date,
       end_date,
       created_by_user_id
     )
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      input.name,
      input.description ?? null,
      input.start_date,
      input.end_date,
      userId,
    ]
  );

  return result.rows[0];
}

export async function findPerformanceCycles(
  page: number,
  limit: number,
  status?: PerformanceCycleStatus,
  search?: string
) {
  const { offset } = pagination(page, limit);
  const values: unknown[] = [];
  const conditions: string[] = [];

  if (status) {
    values.push(status);
    conditions.push(`pc.status = $${values.length}`);
  }

  if (search) {
    values.push(`%${search}%`);
    conditions.push(`pc.name ILIKE $${values.length}`);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM performance_cycles pc
     ${whereClause}`,
    values
  );

  values.push(limit, offset);

  const result = await pool.query(
    `SELECT
       pc.*,
       (
         SELECT COUNT(*)::int
         FROM performance_reviews pr
         WHERE pr.cycle_id = pc.id
       ) AS total_reviews,
       (
         SELECT COUNT(*)::int
         FROM performance_reviews pr
         WHERE pr.cycle_id = pc.id
           AND pr.status = 'FINALIZED'
       ) AS finalized_reviews
     FROM performance_cycles pc
     ${whereClause}
     ORDER BY pc.start_date DESC, pc.created_at DESC
     LIMIT $${values.length - 1}
     OFFSET $${values.length}`,
    values
  );

  const total = countResult.rows[0].total as number;

  return {
    data: result.rows,
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  };
}

export async function findPerformanceCycleById(id: string) {
  const result = await pool.query(
    `SELECT
       pc.*,
       (
         SELECT COUNT(*)::int
         FROM performance_reviews pr
         WHERE pr.cycle_id = pc.id
       ) AS total_reviews,
       (
         SELECT COUNT(*)::int
         FROM performance_reviews pr
         WHERE pr.cycle_id = pc.id
           AND pr.status = 'FINALIZED'
       ) AS finalized_reviews
     FROM performance_cycles pc
     WHERE pc.id = $1`,
    [id]
  );

  return result.rows[0] ?? null;
}

export async function updatePerformanceCycleStatus(
  id: string,
  status: PerformanceCycleStatus
) {
  return withTransaction(async (client) => {
    const currentResult = await client.query(
      `SELECT * FROM performance_cycles WHERE id = $1 FOR UPDATE`,
      [id]
    );

    const current = currentResult.rows[0];

    if (!current) {
      throw new Error("PERFORMANCE_CYCLE_NOT_FOUND");
    }

    const allowedTransitions: Record<string, string[]> = {
      DRAFT: ["ACTIVE", "CANCELLED"],
      ACTIVE: ["UNDER_REVIEW", "CANCELLED"],
      UNDER_REVIEW: ["ACTIVE", "COMPLETED", "CANCELLED"],
    };

    if (!allowedTransitions[current.status]?.includes(status)) {
      throw new Error("INVALID_PERFORMANCE_CYCLE_TRANSITION");
    }

    if (status === "ACTIVE") {
      await client.query(
        `INSERT INTO performance_reviews (cycle_id, employee_id)
         SELECT $1, ee.employee_id
         FROM employee_employments ee
         WHERE ee.employment_status IN ('PROBATION', 'ACTIVE')
           AND NOT EXISTS (
             SELECT 1
             FROM performance_reviews pr
             WHERE pr.cycle_id = $1
               AND pr.employee_id = ee.employee_id
           )
         GROUP BY ee.employee_id
         ON CONFLICT (cycle_id, employee_id) DO NOTHING`,
        [id]
      );
    }

    if (status === "COMPLETED") {
      const pending = await client.query(
        `SELECT COUNT(*)::int AS total
         FROM performance_reviews
         WHERE cycle_id = $1
           AND status <> 'FINALIZED'`,
        [id]
      );

      if ((pending.rows[0].total as number) > 0) {
        throw new Error("PERFORMANCE_REVIEWS_NOT_FINALIZED");
      }
    }

    const result = await client.query(
      `UPDATE performance_cycles
       SET status = $2
       WHERE id = $1
       RETURNING *`,
      [id, status]
    );

    return result.rows[0];
  });
}

// =========================================================
// PERFORMANCE GOALS
// =========================================================

export async function createPerformanceGoal(
  input: CreatePerformanceGoalInput,
  employeeId: string,
  userId: string
) {
  return withTransaction(async (client) => {
    const cycleResult = await client.query(
      `SELECT id, status
       FROM performance_cycles
       WHERE id = $1
       FOR SHARE`,
      [input.cycle_id]
    );

    if (!cycleResult.rows[0]) {
      throw new Error("PERFORMANCE_CYCLE_NOT_FOUND");
    }

    if (cycleResult.rows[0].status !== "ACTIVE") {
      throw new Error("PERFORMANCE_CYCLE_NOT_ACTIVE");
    }

    const result = await client.query(
      `INSERT INTO performance_goals (
         cycle_id,
         employee_id,
         title,
         description,
         measurement_criteria,
         target_value,
         weight,
         created_by_user_id,
         status
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE')
       RETURNING *`,
      [
        input.cycle_id,
        employeeId,
        input.title,
        input.description ?? null,
        input.measurement_criteria ?? null,
        input.target_value ?? null,
        input.weight,
        userId,
      ]
    );

    return result.rows[0];
  });
}

export async function findPerformanceGoals(
  page: number,
  limit: number,
  filters: {
    cycle_id?: string;
    employee_id?: string;
    status?: PerformanceGoalStatus;
  },
  access: PerformanceAccess
) {
  const { offset } = pagination(page, limit);
  const values: unknown[] = [];
  const conditions: string[] = [];

  if (filters.cycle_id) {
    values.push(filters.cycle_id);
    conditions.push(`pg.cycle_id = $${values.length}`);
  }

  if (filters.employee_id) {
    values.push(filters.employee_id);
    conditions.push(`pg.employee_id = $${values.length}`);
  }

  if (filters.status) {
    values.push(filters.status);
    conditions.push(`pg.status = $${values.length}`);
  }

  addScopeCondition(conditions, values, "pg", access);

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM performance_goals pg
     ${whereClause}`,
    values
  );

  values.push(limit, offset);

  const result = await pool.query(
    `SELECT
       pg.*,
       e.employee_code,
       e.first_name,
       e.last_name,
       pc.name AS cycle_name
     FROM performance_goals pg
     INNER JOIN employees e ON e.id = pg.employee_id
     INNER JOIN performance_cycles pc ON pc.id = pg.cycle_id
     ${whereClause}
     ORDER BY pg.created_at DESC
     LIMIT $${values.length - 1}
     OFFSET $${values.length}`,
    values
  );

  const total = countResult.rows[0].total as number;

  return {
    data: result.rows,
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  };
}

export async function findPerformanceGoalById(
  id: string,
  access: PerformanceAccess
) {
  const values: unknown[] = [id];
  const conditions = ["pg.id = $1"];

  addScopeCondition(conditions, values, "pg", access);

  const result = await pool.query(
    `SELECT
       pg.*,
       e.employee_code,
       e.first_name,
       e.last_name,
       pc.name AS cycle_name
     FROM performance_goals pg
     INNER JOIN employees e ON e.id = pg.employee_id
     INNER JOIN performance_cycles pc ON pc.id = pg.cycle_id
     WHERE ${conditions.join(" AND ")}`,
    values
  );

  return result.rows[0] ?? null;
}

export async function updatePerformanceGoal(
  id: string,
  input: UpdatePerformanceGoalInput,
  access: PerformanceAccess
) {
  const fields: string[] = [];
  const values: unknown[] = [id];

  const addField = (column: string, value: unknown) => {
    values.push(value);
    fields.push(`${column} = $${values.length}`);
  };

  if (input.title !== undefined) addField("title", input.title);
  if (input.description !== undefined) {
    addField("description", input.description);
  }
  if (input.measurement_criteria !== undefined) {
    addField("measurement_criteria", input.measurement_criteria);
  }
  if (input.target_value !== undefined) {
    addField("target_value", input.target_value);
  }
  if (input.weight !== undefined) addField("weight", input.weight);
  if (input.progress_percentage !== undefined) {
    addField("progress_percentage", input.progress_percentage);
  }
  if (input.status !== undefined) addField("status", input.status);

  if (fields.length === 0) {
    throw new Error("NO_UPDATE_FIELDS");
  }

  const conditions = ["id = $1"];

  if (access.scope === "SELF") {
    values.push(access.employee_id);
    conditions.push(`employee_id = $${values.length}`);
  } else if (access.scope === "TEAM") {
    values.push(access.employee_id);
    conditions.push(`
      EXISTS (
        SELECT 1
        FROM employee_employments ee
        WHERE ee.employee_id = performance_goals.employee_id
          AND ee.reporting_manager_id = $${values.length}
          AND ee.employment_status IN ('PROBATION', 'ACTIVE')
      )
    `);
  }

  const result = await pool.query(
    `UPDATE performance_goals
     SET ${fields.join(", ")}
     WHERE ${conditions.join(" AND ")}
       AND status IN ('DRAFT', 'ACTIVE')
     RETURNING *`,
    values
  );

  return result.rows[0] ?? null;
}

// =========================================================
// PERFORMANCE REVIEWS
// =========================================================

export async function findPerformanceReviews(
  page: number,
  limit: number,
  filters: {
    cycle_id?: string;
    employee_id?: string;
    status?: PerformanceReviewStatus;
  },
  access: PerformanceAccess
) {
  const { offset } = pagination(page, limit);
  const values: unknown[] = [];
  const conditions: string[] = [];

  if (filters.cycle_id) {
    values.push(filters.cycle_id);
    conditions.push(`pr.cycle_id = $${values.length}`);
  }

  if (filters.employee_id) {
    values.push(filters.employee_id);
    conditions.push(`pr.employee_id = $${values.length}`);
  }

  if (filters.status) {
    values.push(filters.status);
    conditions.push(`pr.status = $${values.length}`);
  }

  addScopeCondition(conditions, values, "pr", access);

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM performance_reviews pr
     ${whereClause}`,
    values
  );

  values.push(limit, offset);

  const result = await pool.query(
    `SELECT
       pr.*,
       e.employee_code,
       e.first_name,
       e.last_name,
       pc.name AS cycle_name
     FROM performance_reviews pr
     INNER JOIN employees e ON e.id = pr.employee_id
     INNER JOIN performance_cycles pc ON pc.id = pr.cycle_id
     ${whereClause}
     ORDER BY pr.created_at DESC
     LIMIT $${values.length - 1}
     OFFSET $${values.length}`,
    values
  );

  const total = countResult.rows[0].total as number;

  return {
    data: result.rows,
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  };
}

export async function findPerformanceReviewById(
  id: string,
  access: PerformanceAccess
) {
  const values: unknown[] = [id];
  const conditions = ["pr.id = $1"];

  addScopeCondition(conditions, values, "pr", access);

  const result = await pool.query(
    `SELECT
       pr.*,
       e.employee_code,
       e.first_name,
       e.last_name,
       pc.name AS cycle_name
     FROM performance_reviews pr
     INNER JOIN employees e ON e.id = pr.employee_id
     INNER JOIN performance_cycles pc ON pc.id = pr.cycle_id
     WHERE ${conditions.join(" AND ")}`,
    values
  );

  return result.rows[0] ?? null;
}

export async function submitSelfAssessment(
  reviewId: string,
  employeeId: string,
  input: SubmitSelfAssessmentInput
) {
  const result = await pool.query(
    `UPDATE performance_reviews pr
     SET
       self_rating = $3,
       self_comments = $4,
       self_submitted_at = clock_timestamp(),
       status = 'SELF_SUBMITTED'
     FROM performance_cycles pc
     WHERE pr.id = $1
       AND pr.employee_id = $2
       AND pr.cycle_id = pc.id
       AND pc.status = 'ACTIVE'
       AND pr.status = 'DRAFT'
     RETURNING pr.*`,
    [
      reviewId,
      employeeId,
      input.self_rating,
      input.self_comments,
    ]
  );

  return result.rows[0] ?? null;
}

export async function submitManagerAssessment(
  reviewId: string,
  managerEmployeeId: string,
  input: SubmitManagerAssessmentInput
) {
  const result = await pool.query(
    `UPDATE performance_reviews pr
     SET
       manager_rating = $3,
       manager_comments = $4,
       reviewed_by_employee_id = $2,
       manager_submitted_at = clock_timestamp(),
       status = 'MANAGER_REVIEWED'
     FROM performance_cycles pc
     WHERE pr.id = $1
       AND pr.cycle_id = pc.id
       AND pc.status IN ('ACTIVE', 'UNDER_REVIEW')
       AND pr.status = 'SELF_SUBMITTED'
       AND EXISTS (
         SELECT 1
         FROM employee_employments ee
         WHERE ee.employee_id = pr.employee_id
           AND ee.reporting_manager_id = $2
           AND ee.employment_status IN ('PROBATION', 'ACTIVE')
       )
     RETURNING pr.*`,
    [
      reviewId,
      managerEmployeeId,
      input.manager_rating,
      input.manager_comments,
    ]
  );

  return result.rows[0] ?? null;
}

export async function finalizePerformanceReview(
  reviewId: string,
  userId: string,
  input: FinalizePerformanceReviewInput
) {
  const result = await pool.query(
    `UPDATE performance_reviews pr
     SET
       final_rating = $3,
       hr_comments = $4,
       finalized_by_user_id = $2,
       finalized_at = clock_timestamp(),
       status = 'FINALIZED'
     FROM performance_cycles pc
     WHERE pr.id = $1
       AND pr.cycle_id = pc.id
       AND pc.status IN ('ACTIVE', 'UNDER_REVIEW')
       AND pr.status = 'MANAGER_REVIEWED'
     RETURNING pr.*`,
    [
      reviewId,
      userId,
      input.final_rating,
      input.hr_comments,
    ]
  );

  return result.rows[0] ?? null;
}

export async function findMyPerformanceGoals(
  employeeId: string,
  page: number,
  limit: number
) {
  return findPerformanceGoals(
    page,
    limit,
    { employee_id: employeeId },
    { scope: "SELF", employee_id: employeeId }
  );
}

export async function findMyPerformanceReviews(
  employeeId: string,
  page: number,
  limit: number
) {
  return findPerformanceReviews(
    page,
    limit,
    { employee_id: employeeId },
    { scope: "SELF", employee_id: employeeId }
  );
}
