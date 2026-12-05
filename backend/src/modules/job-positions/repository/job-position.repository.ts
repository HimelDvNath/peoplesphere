
import { pool } from "../../../config/database.js";

import type {
  CreateJobPositionInput,
  JobPositionListFilters,
  JobPositionListResult,
  JobPositionRecord,
  UpdateJobPositionInput,
} from "../types/job-position.types.js";

interface CountRecord {
  total: string;
}

export async function isActiveDepartment(
  departmentId: string,
): Promise<boolean> {
  const result = await pool.query(
    `
      SELECT id
      FROM departments
      WHERE id = $1
        AND is_active = TRUE
      LIMIT 1
    `,
    [departmentId],
  );

  return result.rowCount === 1;
}

export async function isActiveDesignation(
  designationId: string,
): Promise<boolean> {
  const result = await pool.query(
    `
      SELECT id
      FROM designations
      WHERE id = $1
        AND is_active = TRUE
      LIMIT 1
    `,
    [designationId],
  );

  return result.rowCount === 1;
}

export async function isActiveReportingPosition(
  positionId: string,
  excludePositionId?: string,
): Promise<boolean> {
  const result = await pool.query(
    `
      SELECT id
      FROM job_positions
      WHERE id = $1
        AND is_active = TRUE
        AND ($2::uuid IS NULL OR id <> $2::uuid)
      LIMIT 1
    `,
    [positionId, excludePositionId ?? null],
  );

  return result.rowCount === 1;
}

export async function findJobPositionByCode(
  positionCode: string,
): Promise<JobPositionRecord | null> {
  const result = await pool.query<JobPositionRecord>(
    `
      SELECT
        jp.id,
        jp.department_id,
        d.name AS department_name,
        jp.designation_id,
        des.name AS designation_name,
        jp.position_code,
        jp.description,
        jp.employment_type,
        jp.reports_to_position_id,
        parent.position_code AS reports_to_position_code,
        jp.is_active,
        COALESCE(employee_stats.employee_count, 0)::int
          AS employee_count,
        jp.created_at,
        jp.updated_at
      FROM job_positions jp
      INNER JOIN departments d
        ON d.id = jp.department_id
      INNER JOIN designations des
        ON des.id = jp.designation_id
      LEFT JOIN job_positions parent
        ON parent.id = jp.reports_to_position_id
      LEFT JOIN LATERAL (
        SELECT COUNT(*) AS employee_count
        FROM employee_employments ee
        WHERE ee.job_position_id = jp.id
          AND ee.employment_status IN ('PROBATION', 'ACTIVE')
      ) employee_stats ON TRUE
      WHERE LOWER(jp.position_code) = LOWER($1)
      LIMIT 1
    `,
    [positionCode],
  );

  return result.rows[0] ?? null;
}

export async function findJobPositionById(
  id: string,
): Promise<JobPositionRecord | null> {
  const result = await pool.query<JobPositionRecord>(
    `
      SELECT
        jp.id,
        jp.department_id,
        d.name AS department_name,
        jp.designation_id,
        des.name AS designation_name,
        jp.position_code,
        jp.description,
        jp.employment_type,
        jp.reports_to_position_id,
        parent.position_code AS reports_to_position_code,
        jp.is_active,
        COALESCE(employee_stats.employee_count, 0)::int
          AS employee_count,
        jp.created_at,
        jp.updated_at
      FROM job_positions jp
      INNER JOIN departments d
        ON d.id = jp.department_id
      INNER JOIN designations des
        ON des.id = jp.designation_id
      LEFT JOIN job_positions parent
        ON parent.id = jp.reports_to_position_id
      LEFT JOIN LATERAL (
        SELECT COUNT(*) AS employee_count
        FROM employee_employments ee
        WHERE ee.job_position_id = jp.id
          AND ee.employment_status IN ('PROBATION', 'ACTIVE')
      ) employee_stats ON TRUE
      WHERE jp.id = $1
      LIMIT 1
    `,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function findJobPositions(
  filters: JobPositionListFilters,
): Promise<JobPositionListResult> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  const addCondition = (condition: string, value: unknown) => {
    values.push(value);
    conditions.push(condition.replace("?", `$${values.length}`));
  };

  if (filters.search) {
    addCondition(
      `(
        jp.position_code ILIKE ?
        OR jp.description ILIKE ?
        OR d.name ILIKE ?
        OR des.name ILIKE ?
      )`,
      `%${filters.search}%`,
    );

    // The search condition uses four placeholders.
    const lastIndex = values.length;
    conditions[conditions.length - 1] = `(
      jp.position_code ILIKE $${lastIndex}
      OR jp.description ILIKE $${lastIndex}
      OR d.name ILIKE $${lastIndex}
      OR des.name ILIKE $${lastIndex}
    )`;
  }

  if (filters.department_id) {
    addCondition("jp.department_id = ?", filters.department_id);
  }

  if (filters.designation_id) {
    addCondition("jp.designation_id = ?", filters.designation_id);
  }

  if (filters.employment_type) {
    addCondition("jp.employment_type = ?", filters.employment_type);
  }

  if (filters.is_active !== undefined) {
    addCondition("jp.is_active = ?", filters.is_active);
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

  const countResult = await pool.query<CountRecord>(
    `
      SELECT COUNT(*) AS total
      FROM job_positions jp
      INNER JOIN departments d
        ON d.id = jp.department_id
      INNER JOIN designations des
        ON des.id = jp.designation_id
      ${whereClause}
    `,
    values,
  );

  const total = Number(countResult.rows[0]?.total ?? 0);
  const offset = (filters.page - 1) * filters.limit;

  const dataValues = [...values, filters.limit, offset];

  const result = await pool.query<JobPositionRecord>(
    `
      SELECT
        jp.id,
        jp.department_id,
        d.name AS department_name,
        jp.designation_id,
        des.name AS designation_name,
        jp.position_code,
        jp.description,
        jp.employment_type,
        jp.reports_to_position_id,
        parent.position_code AS reports_to_position_code,
        jp.is_active,
        COALESCE(employee_stats.employee_count, 0)::int
          AS employee_count,
        jp.created_at,
        jp.updated_at
      FROM job_positions jp
      INNER JOIN departments d
        ON d.id = jp.department_id
      INNER JOIN designations des
        ON des.id = jp.designation_id
      LEFT JOIN job_positions parent
        ON parent.id = jp.reports_to_position_id
      LEFT JOIN LATERAL (
        SELECT COUNT(*) AS employee_count
        FROM employee_employments ee
        WHERE ee.job_position_id = jp.id
          AND ee.employment_status IN ('PROBATION', 'ACTIVE')
      ) employee_stats ON TRUE
      ${whereClause}
      ORDER BY jp.created_at DESC
      LIMIT $${dataValues.length - 1}
      OFFSET $${dataValues.length}
    `,
    dataValues,
  );

  return {
    data: result.rows,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}

export async function createJobPosition(
  input: CreateJobPositionInput,
): Promise<JobPositionRecord> {
  const result = await pool.query<{ id: string }>(
    `
      INSERT INTO job_positions (
        department_id,
        designation_id,
        position_code,
        description,
        employment_type,
        reports_to_position_id
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
    `,
    [
      input.department_id,
      input.designation_id,
      input.position_code,
      input.description ?? null,
      input.employment_type ?? null,
      input.reports_to_position_id ?? null,
    ],
  );

  const id = result.rows[0]?.id;

  if (!id) {
    throw new Error("Failed to create job position");
  }

  const position = await findJobPositionById(id);

  if (!position) {
    throw new Error("Created job position could not be retrieved");
  }

  return position;
}

export async function updateJobPosition(
  id: string,
  input: UpdateJobPositionInput,
): Promise<JobPositionRecord | null> {
  const fields: string[] = [];
  const values: unknown[] = [];

  const allowedFields: Record<string, string> = {
    department_id: "department_id",
    designation_id: "designation_id",
    position_code: "position_code",
    description: "description",
    employment_type: "employment_type",
    reports_to_position_id: "reports_to_position_id",
  };

  for (const [key, value] of Object.entries(input)) {
    const column = allowedFields[key];

    if (column) {
      values.push(value);
      fields.push(`${column} = $${values.length}`);
    }
  }

  if (fields.length === 0) {
    return findJobPositionById(id);
  }

  values.push(id);

  const result = await pool.query(
    `
      UPDATE job_positions
      SET
        ${fields.join(", ")},
        updated_at = NOW()
      WHERE id = $${values.length}
      RETURNING id
    `,
    values,
  );

  if (result.rowCount !== 1) {
    return null;
  }

  return findJobPositionById(id);
}

export async function updateJobPositionStatus(
  id: string,
  isActive: boolean,
): Promise<JobPositionRecord | null> {
  const result = await pool.query(
    `
      UPDATE job_positions
      SET
        is_active = $1,
        updated_at = NOW()
      WHERE id = $2
      RETURNING id
    `,
    [isActive, id],
  );

  if (result.rowCount !== 1) {
    return null;
  }

  return findJobPositionById(id);
}

export async function hasJobPositionReferences(
  id: string,
): Promise<boolean> {
  const result = await pool.query<{ exists: boolean }>(
    `
      SELECT EXISTS (
        SELECT 1
        FROM employee_employments
        WHERE job_position_id = $1

        UNION ALL

        SELECT 1
        FROM job_positions
        WHERE reports_to_position_id = $1
      ) AS exists
    `,
    [id],
  );

  return result.rows[0]?.exists ?? false;
}

export async function deleteJobPosition(
  id: string,
): Promise<boolean> {
  const result = await pool.query(
    `
      DELETE FROM job_positions
      WHERE id = $1
      RETURNING id
    `,
    [id],
  );

  return result.rowCount === 1;
}
