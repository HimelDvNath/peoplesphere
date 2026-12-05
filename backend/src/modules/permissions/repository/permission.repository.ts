
import { pool } from "../../../config/database.js";

import type {
  CreatePermissionInput,
  PermissionListFilters,
  PermissionListResult,
  PermissionRecord,
  RolePermissionRecord,
  UpdatePermissionInput,
} from "../types/permission.types.js";

export async function findPermissionById(
  permissionId: string,
): Promise<PermissionRecord | null> {
  const result = await pool.query<PermissionRecord>(
    `
      SELECT
        p.id,
        p.name,
        p.module,
        p.description,
        p.created_at,
        COUNT(DISTINCT rp.role_id)::int AS role_count
      FROM permissions p
      LEFT JOIN role_permissions rp
        ON rp.permission_id = p.id
      WHERE p.id = $1
      GROUP BY p.id
    `,
    [permissionId],
  );

  return result.rows[0] ?? null;
}

export async function findPermissionByName(
  name: string,
): Promise<PermissionRecord | null> {
  const result = await pool.query<PermissionRecord>(
    `
      SELECT
        p.id,
        p.name,
        p.module,
        p.description,
        p.created_at,
        COUNT(DISTINCT rp.role_id)::int AS role_count
      FROM permissions p
      LEFT JOIN role_permissions rp
        ON rp.permission_id = p.id
      WHERE LOWER(p.name) = LOWER($1)
      GROUP BY p.id
    `,
    [name],
  );

  return result.rows[0] ?? null;
}

export async function findPermissions(
  filters: PermissionListFilters,
): Promise<PermissionListResult> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (filters.search) {
    values.push(`%${filters.search}%`);
    conditions.push(
      `(p.name ILIKE $${values.length} OR p.description ILIKE $${values.length})`,
    );
  }

  if (filters.module) {
    values.push(filters.module);
    conditions.push(`p.module = $${values.length}`);
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

  const countResult = await pool.query<{ total: string }>(
    `
      SELECT COUNT(*)::text AS total
      FROM permissions p
      ${whereClause}
    `,
    values,
  );

  const total = Number(countResult.rows[0]?.total ?? 0);
  const offset = (filters.page - 1) * filters.limit;

  const dataResult = await pool.query<PermissionRecord>(
    `
      SELECT
        p.id,
        p.name,
        p.module,
        p.description,
        p.created_at,
        COUNT(DISTINCT rp.role_id)::int AS role_count
      FROM permissions p
      LEFT JOIN role_permissions rp
        ON rp.permission_id = p.id
      ${whereClause}
      GROUP BY p.id
      ORDER BY p.module ASC, p.name ASC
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

export async function createPermission(
  input: CreatePermissionInput,
): Promise<string> {
  const result = await pool.query<{ id: string }>(
    `
      INSERT INTO permissions (name, module, description)
      VALUES ($1, $2, $3)
      RETURNING id
    `,
    [input.name, input.module, input.description ?? null],
  );

  const permission = result.rows[0];

  if (!permission) {
    throw new Error("PERMISSION_CREATE_FAILED");
  }

  return permission.id;
}

export async function updatePermission(
  permissionId: string,
  input: UpdatePermissionInput,
): Promise<boolean> {
  const result = await pool.query(
    `
      UPDATE permissions
      SET
        name = COALESCE($2, name),
        module = COALESCE($3, module),
        description = CASE
          WHEN $4::boolean THEN $5
          ELSE description
        END
      WHERE id = $1
      RETURNING id
    `,
    [
      permissionId,
      input.name ?? null,
      input.module ?? null,
      input.description !== undefined,
      input.description ?? null,
    ],
  );

  return result.rowCount === 1;
}

export async function deletePermission(
  permissionId: string,
): Promise<"DELETED" | "NOT_FOUND" | "IN_USE"> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const permissionResult = await client.query(
      `
        SELECT id
        FROM permissions
        WHERE id = $1
        FOR UPDATE
      `,
      [permissionId],
    );

    if (permissionResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return "NOT_FOUND";
    }

    const usageResult = await client.query(
      `
        SELECT 1
        FROM role_permissions
        WHERE permission_id = $1
        LIMIT 1
      `,
      [permissionId],
    );

    if (usageResult.rowCount && usageResult.rowCount > 0) {
      await client.query("ROLLBACK");
      return "IN_USE";
    }

    await client.query(
      `DELETE FROM permissions WHERE id = $1`,
      [permissionId],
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

export async function findRolePermissions(
  roleId: string,
): Promise<RolePermissionRecord[] | null> {
  const roleResult = await pool.query(
    `SELECT id FROM roles WHERE id = $1`,
    [roleId],
  );

  if (roleResult.rowCount === 0) {
    return null;
  }

  const result = await pool.query<RolePermissionRecord>(
    `
      SELECT
        p.id,
        p.name,
        p.module,
        p.description,
        p.created_at
      FROM role_permissions rp
      INNER JOIN permissions p
        ON p.id = rp.permission_id
      WHERE rp.role_id = $1
      ORDER BY p.module ASC, p.name ASC
    `,
    [roleId],
  );

  return result.rows;
}

export async function replaceRolePermissions(
  roleId: string,
  permissionIds: string[],
): Promise<
  "UPDATED" | "ROLE_NOT_FOUND" | "INVALID_PERMISSION_IDS"
> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const roleResult = await client.query(
      `
        SELECT id
        FROM roles
        WHERE id = $1
        FOR UPDATE
      `,
      [roleId],
    );

    if (roleResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return "ROLE_NOT_FOUND";
    }

    if (permissionIds.length > 0) {
      const permissionResult = await client.query<{ id: string }>(
        `
          SELECT id
          FROM permissions
          WHERE id = ANY($1::uuid[])
        `,
        [permissionIds],
      );

      if (permissionResult.rowCount !== permissionIds.length) {
        await client.query("ROLLBACK");
        return "INVALID_PERMISSION_IDS";
      }
    }

    await client.query(
      `DELETE FROM role_permissions WHERE role_id = $1`,
      [roleId],
    );

    if (permissionIds.length > 0) {
      await client.query(
        `
          INSERT INTO role_permissions (role_id, permission_id)
          SELECT $1, permission_id
          FROM UNNEST($2::uuid[]) AS permission_id
          ON CONFLICT (role_id, permission_id) DO NOTHING
        `,
        [roleId, permissionIds],
      );
    }

    await client.query("COMMIT");

    return "UPDATED";
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function addRolePermission(
  roleId: string,
  permissionId: string,
): Promise<
  "ADDED" | "ROLE_NOT_FOUND" | "PERMISSION_NOT_FOUND"
> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const roleResult = await client.query(
      `SELECT id FROM roles WHERE id = $1 FOR UPDATE`,
      [roleId],
    );

    if (roleResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return "ROLE_NOT_FOUND";
    }

    const permissionResult = await client.query(
      `SELECT id FROM permissions WHERE id = $1`,
      [permissionId],
    );

    if (permissionResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return "PERMISSION_NOT_FOUND";
    }

    await client.query(
      `
        INSERT INTO role_permissions (role_id, permission_id)
        VALUES ($1, $2)
        ON CONFLICT (role_id, permission_id) DO NOTHING
      `,
      [roleId, permissionId],
    );

    await client.query("COMMIT");

    return "ADDED";
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function removeRolePermission(
  roleId: string,
  permissionId: string,
): Promise<
  "REMOVED" | "ROLE_NOT_FOUND" | "PERMISSION_NOT_FOUND" | "NOT_ASSIGNED"
> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const roleResult = await client.query(
      `SELECT id FROM roles WHERE id = $1 FOR UPDATE`,
      [roleId],
    );

    if (roleResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return "ROLE_NOT_FOUND";
    }

    const permissionResult = await client.query(
      `SELECT id FROM permissions WHERE id = $1`,
      [permissionId],
    );

    if (permissionResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return "PERMISSION_NOT_FOUND";
    }

    const deleteResult = await client.query(
      `
        DELETE FROM role_permissions
        WHERE role_id = $1 AND permission_id = $2
      `,
      [roleId, permissionId],
    );

    if (deleteResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return "NOT_ASSIGNED";
    }

    await client.query("COMMIT");

    return "REMOVED";
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
