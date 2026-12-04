import { pool } from "../../../config/database.js";
import type {
  CreateDepartmentInput,
  Department,
  DepartmentListFilters,
  DepartmentListResult,
  UpdateDepartmentInput,
} from "../types/department.types.js";

export async function findDepartmentById(
  id: string,
): Promise<Department | null> {
  const query = `
    SELECT
      d.id,
      d.name,
      d.code,
      d.description,
      d.is_active,
      d.created_at,
      d.updated_at,
      COUNT(DISTINCT e.id)::int AS employee_count
    FROM departments d
    LEFT JOIN job_positions jp
      ON jp.department_id = d.id
    LEFT JOIN employee_employments ee
      ON ee.job_position_id = jp.id
     AND ee.employment_status IN ('PROBATION', 'ACTIVE')
    LEFT JOIN employees e
      ON e.id = ee.employee_id
    WHERE d.id = $1
    GROUP BY d.id
  `;

  const result = await pool.query<Department>(query, [id]);

  return result.rows[0] ?? null;
}

export async function findDepartmentByCode(
  code: string,
): Promise<Department | null> {
  const result = await pool.query<Department>(
    `
      SELECT *
      FROM departments
      WHERE LOWER(code) = LOWER($1)
      LIMIT 1
    `,
    [code],
  );

  return result.rows[0] ?? null;
}

export async function findDepartmentByName(
  name: string,
  excludeId?: string,
): Promise<Department | null> {
  const result = await pool.query<Department>(
    `
      SELECT *
      FROM departments
      WHERE LOWER(name) = LOWER($1)
        AND ($2::uuid IS NULL OR id <> $2::uuid)
      LIMIT 1
    `,
    [name, excludeId ?? null],
  );

  return result.rows[0] ?? null;
}

export async function findDepartments(
  filters: DepartmentListFilters,
): Promise<DepartmentListResult> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (filters.search) {
    values.push(`%${filters.search}%`);
    conditions.push(`
      (
        d.name ILIKE $${values.length}
        OR d.code ILIKE $${values.length}
        OR COALESCE(d.description, '') ILIKE $${values.length}
      )
    `);
  }

  if (filters.is_active !== undefined) {
    values.push(filters.is_active);
    conditions.push(`d.is_active = $${values.length}`);
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

  const countQuery = `
    SELECT COUNT(*)::int AS total
    FROM departments d
    ${whereClause}
  `;

  const countResult = await pool.query<{ total: number }>(
    countQuery,
    values,
  );

  const total = countResult.rows[0]?.total ?? 0;
  const offset = (filters.page - 1) * filters.limit;

  const listValues = [...values, filters.limit, offset];

  const listQuery = `
    SELECT
      d.id,
      d.name,
      d.code,
      d.description,
      d.is_active,
      d.created_at,
      d.updated_at,
      COUNT(DISTINCT e.id)::int AS employee_count
    FROM departments d
    LEFT JOIN job_positions jp
      ON jp.department_id = d.id
    LEFT JOIN employee_employments ee
      ON ee.job_position_id = jp.id
     AND ee.employment_status IN ('PROBATION', 'ACTIVE')
    LEFT JOIN employees e
      ON e.id = ee.employee_id
    ${whereClause}
    GROUP BY d.id
    ORDER BY d.created_at DESC
    LIMIT $${values.length + 1}
    OFFSET $${values.length + 2}
  `;

  const result = await pool.query<Department>(
    listQuery,
    listValues,
  );

  return {
    departments: result.rows,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}

export async function createDepartment(
  input: CreateDepartmentInput,
): Promise<Department> {
  const result = await pool.query<Department>(
    `
      INSERT INTO departments (
        name,
        code,
        description
      )
      VALUES ($1, $2, $3)
      RETURNING *
    `,
    [
      input.name,
      input.code,
      input.description ?? null,
    ],
  );

  return result.rows[0]!;
}

export async function updateDepartment(
  id: string,
  input: UpdateDepartmentInput,
): Promise<Department | null> {
  const fields: string[] = [];
  const values: unknown[] = [];

  if (input.name !== undefined) {
    values.push(input.name);
    fields.push(`name = $${values.length}`);
  }

  if (input.code !== undefined) {
    values.push(input.code);
    fields.push(`code = $${values.length}`);
  }

  if (input.description !== undefined) {
    values.push(input.description);
    fields.push(`description = $${values.length}`);
  }

  if (fields.length === 0) {
    return findDepartmentById(id);
  }

  fields.push("updated_at = NOW()");
  values.push(id);

  const result = await pool.query<Department>(
    `
      UPDATE departments
      SET ${fields.join(", ")}
      WHERE id = $${values.length}
      RETURNING *
    `,
    values,
  );

  return result.rows[0] ?? null;
}

export async function updateDepartmentStatus(
  id: string,
  isActive: boolean,
): Promise<Department | null> {
  const result = await pool.query<Department>(
    `
      UPDATE departments
      SET
        is_active = $1,
        updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `,
    [isActive, id],
  );

  return result.rows[0] ?? null;
}

export async function hasJobPositions(
  departmentId: string,
): Promise<boolean> {
  const result = await pool.query<{ exists: boolean }>(
    `
      SELECT EXISTS (
        SELECT 1
        FROM job_positions
        WHERE department_id = $1
      ) AS exists
    `,
    [departmentId],
  );

  return result.rows[0]?.exists ?? false;
}

export async function deleteDepartment(
  id: string,
): Promise<boolean> {
  const result = await pool.query(
    `
      DELETE FROM departments
      WHERE id = $1
    `,
    [id],
  );

  return (result.rowCount ?? 0) > 0;
}