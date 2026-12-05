import { pool } from "../../../config/database.js";

import type {
  CreateDesignationInput,
  Designation,
  DesignationListFilters,
  DesignationListResult,
  UpdateDesignationInput,
} from "../types/designation.types.js";

export async function findDesignationById(
  id: string,
): Promise<Designation | null> {
  const result = await pool.query<Designation>(
    `
      SELECT
        d.id,
        d.name,
        d.code,
        d.level,
        d.description,
        d.is_active,
        d.created_at,
        d.updated_at,
        COUNT(DISTINCT e.id)::int AS employee_count
      FROM designations d
      LEFT JOIN job_positions jp
        ON jp.designation_id = d.id
      LEFT JOIN employee_employments ee
        ON ee.job_position_id = jp.id
       AND ee.employment_status IN ('PROBATION', 'ACTIVE')
      LEFT JOIN employees e
        ON e.id = ee.employee_id
      WHERE d.id = $1
      GROUP BY d.id
    `,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function findDesignationByCode(
  code: string,
): Promise<Designation | null> {
  const result = await pool.query<Designation>(
    `
      SELECT *
      FROM designations
      WHERE LOWER(code) = LOWER($1)
      LIMIT 1
    `,
    [code],
  );

  return result.rows[0] ?? null;
}

export async function findDesignationByName(
  name: string,
  excludeId?: string,
): Promise<Designation | null> {
  const result = await pool.query<Designation>(
    `
      SELECT *
      FROM designations
      WHERE LOWER(name) = LOWER($1)
        AND ($2::uuid IS NULL OR id <> $2::uuid)
      LIMIT 1
    `,
    [name, excludeId ?? null],
  );

  return result.rows[0] ?? null;
}

export async function findDesignations(
  filters: DesignationListFilters,
): Promise<DesignationListResult> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (filters.search) {
    values.push(`%${filters.search}%`);

    conditions.push(`
      (
        d.name ILIKE $${values.length}
        OR d.code ILIKE $${values.length}
        OR COALESCE(d.description, '') ILIKE $${values.length}
        OR d.level::text ILIKE $${values.length}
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

  const countResult = await pool.query<{ total: number }>(
    `
      SELECT COUNT(*)::int AS total
      FROM designations d
      ${whereClause}
    `,
    values,
  );

  const total = countResult.rows[0]?.total ?? 0;
  const offset = (filters.page - 1) * filters.limit;

  const listValues = [
    ...values,
    filters.limit,
    offset,
  ];

  const result = await pool.query<Designation>(
    `
      SELECT
        d.id,
        d.name,
        d.code,
        d.level,
        d.description,
        d.is_active,
        d.created_at,
        d.updated_at,
        COUNT(DISTINCT e.id)::int AS employee_count
      FROM designations d
      LEFT JOIN job_positions jp
        ON jp.designation_id = d.id
      LEFT JOIN employee_employments ee
        ON ee.job_position_id = jp.id
       AND ee.employment_status IN ('PROBATION', 'ACTIVE')
      LEFT JOIN employees e
        ON e.id = ee.employee_id
      ${whereClause}
      GROUP BY d.id
      ORDER BY d.level ASC, d.created_at DESC
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `,
    listValues,
  );

  return {
    designations: result.rows,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}

export async function createDesignation(
  input: CreateDesignationInput,
): Promise<Designation> {
  const result = await pool.query<Designation>(
    `
      INSERT INTO designations (
        name,
        code,
        level,
        description
      )
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `,
    [
      input.name,
      input.code,
      input.level,
      input.description ?? null,
    ],
  );

  return result.rows[0]!;
}

export async function updateDesignation(
  id: string,
  input: UpdateDesignationInput,
): Promise<Designation | null> {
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

  if (input.level !== undefined) {
    values.push(input.level);
    fields.push(`level = $${values.length}`);
  }

  if (input.description !== undefined) {
    values.push(input.description);
    fields.push(`description = $${values.length}`);
  }

  if (fields.length === 0) {
    return findDesignationById(id);
  }

  fields.push("updated_at = NOW()");
  values.push(id);

  const result = await pool.query<Designation>(
    `
      UPDATE designations
      SET ${fields.join(", ")}
      WHERE id = $${values.length}
      RETURNING *
    `,
    values,
  );

  return result.rows[0] ?? null;
}

export async function updateDesignationStatus(
  id: string,
  isActive: boolean,
): Promise<Designation | null> {
  const result = await pool.query<Designation>(
    `
      UPDATE designations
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
  designationId: string,
): Promise<boolean> {
  const result = await pool.query<{ exists: boolean }>(
    `
      SELECT EXISTS (
        SELECT 1
        FROM job_positions
        WHERE designation_id = $1
      ) AS exists
    `,
    [designationId],
  );

  return result.rows[0]?.exists ?? false;
}

export async function deleteDesignation(
  id: string,
): Promise<boolean> {
  const result = await pool.query(
    `
      DELETE FROM designations
      WHERE id = $1
    `,
    [id],
  );

  return (result.rowCount ?? 0) > 0;
}