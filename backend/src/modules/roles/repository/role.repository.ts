
import { pool } from "../../../config/database.js";
import type {
  CreateRoleInput,
  RoleListFilters,
  RoleListResult,
  RoleRecord,
  UpdateRoleInput,
} from "../types/role.types.js";

export async function findRoleById(
  roleId: string,
): Promise<RoleRecord | null> {
  const result = await pool.query<RoleRecord>(
    `
      SELECT
        r.id,
        r.name,
        r.description,
        r.is_system_role,
        COUNT(DISTINCT ur.user_id)::int AS user_count,
        COUNT(DISTINCT rp.permission_id)::int AS permission_count,
        r.created_at,
        r.updated_at
      FROM roles r
      LEFT JOIN user_roles ur ON ur.role_id = r.id
      LEFT JOIN role_permissions rp ON rp.role_id = r.id
      WHERE r.id = $1
      GROUP BY r.id
    `,
    [roleId],
  );

  return result.rows[0] ?? null;
}

export async function findRoleByName(
  name: string,
): Promise<RoleRecord | null> {
  const result = await pool.query<RoleRecord>(
    `
      SELECT
        r.id,
        r.name,
        r.description,
        r.is_system_role,
        COUNT(DISTINCT ur.user_id)::int AS user_count,
        COUNT(DISTINCT rp.permission_id)::int AS permission_count,
        r.created_at,
        r.updated_at
      FROM roles r
      LEFT JOIN user_roles ur ON ur.role_id = r.id
      LEFT JOIN role_permissions rp ON rp.role_id = r.id
      WHERE LOWER(r.name) = LOWER($1)
      GROUP BY r.id
    `,
    [name],
  );

  return result.rows[0] ?? null;
}

export async function findRoles(
  filters: RoleListFilters,
): Promise<RoleListResult> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (filters.search) {
    values.push(`%${filters.search}%`);
    conditions.push(
      `(r.name ILIKE $${values.length} OR r.description ILIKE $${values.length})`,
    );
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

  const countResult = await pool.query<{ total: string }>(
    `
      SELECT COUNT(*)::text AS total
      FROM roles r
      ${whereClause}
    `,
    values,
  );

  const total = Number(countResult.rows[0]?.total ?? 0);
  const offset = (filters.page - 1) * filters.limit;

  const dataResult = await pool.query<RoleRecord>(
    `
      SELECT
        r.id,
        r.name,
        r.description,
        r.is_system_role,
        COUNT(DISTINCT ur.user_id)::int AS user_count,
        COUNT(DISTINCT rp.permission_id)::int AS permission_count,
        r.created_at,
        r.updated_at
      FROM roles r
      LEFT JOIN user_roles ur ON ur.role_id = r.id
      LEFT JOIN role_permissions rp ON rp.role_id = r.id
      ${whereClause}
      GROUP BY r.id
      ORDER BY r.is_system_role DESC, r.name ASC
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `,
    [...values, filters.limit, offset],
  );

  return {
    data: dataResult.rows,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}

export async function createRole(
  input: CreateRoleInput,
): Promise<string> {
  const result = await pool.query<{ id: string }>(
    `
      INSERT INTO roles (name, description, is_system_role)
      VALUES ($1, $2, FALSE)
      RETURNING id
    `,
    [input.name, input.description ?? null],
  );

  const role = result.rows[0];

  if (!role) {
    throw new Error("ROLE_CREATE_FAILED");
  }

  return role.id;
}

export async function updateRole(
  roleId: string,
  input: UpdateRoleInput,
): Promise<boolean> {
  const result = await pool.query(
    `
      UPDATE roles
      SET
        name = COALESCE($2, name),
        description = CASE
          WHEN $3::boolean THEN $4
          ELSE description
        END,
        updated_at = NOW()
      WHERE id = $1
      RETURNING id
    `,
    [
      roleId,
      input.name ?? null,
      input.description !== undefined,
      input.description ?? null,
    ],
  );

  return result.rowCount === 1;
}

export async function deleteRole(
  roleId: string,
): Promise<"DELETED" | "NOT_FOUND" | "SYSTEM_ROLE" | "ROLE_IN_USE"> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const roleResult = await client.query<{
      id: string;
      is_system_role: boolean;
    }>(
      `
        SELECT id, is_system_role
        FROM roles
        WHERE id = $1
        FOR UPDATE
      `,
      [roleId],
    );

    const role = roleResult.rows[0];

    if (!role) {
      await client.query("ROLLBACK");
      return "NOT_FOUND";
    }

    if (role.is_system_role) {
      await client.query("ROLLBACK");
      return "SYSTEM_ROLE";
    }

    const userResult = await client.query(
      `
        SELECT 1
        FROM user_roles
        WHERE role_id = $1
        LIMIT 1
      `,
      [roleId],
    );

    if (userResult.rowCount && userResult.rowCount > 0) {
      await client.query("ROLLBACK");
      return "ROLE_IN_USE";
    }

    await client.query(
      `DELETE FROM role_permissions WHERE role_id = $1`,
      [roleId],
    );

    await client.query(
      `DELETE FROM roles WHERE id = $1`,
      [roleId],
    );

    await client.query("COMMIT");

    return "DELETED";
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
