
import { pool } from "../../../config/database.js";

import type {
  UserListFilters,
  UserListResult,
  UserRecord,
  UserSessionRecord,
  AccountStatus,
} from "../types/user.types.js";

interface CountRecord {
  total: string;
}

export async function findUserById(
  id: string,
): Promise<UserRecord | null> {
  const result = await pool.query<UserRecord>(
    `
      SELECT
        u.id,
        u.employee_id,
        e.employee_code,
        e.first_name,
        e.last_name,
        u.username,
        u.account_status,
        u.must_change_password,
        u.last_login_at,
        u.password_changed_at,
        COALESCE(
          ARRAY_AGG(DISTINCT r.name)
            FILTER (WHERE r.name IS NOT NULL),
          ARRAY[]::varchar[]
        ) AS roles,
        u.created_at,
        u.updated_at
      FROM users u
      INNER JOIN employees e ON e.id = u.employee_id
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      WHERE u.id = $1
      GROUP BY u.id, e.id
      LIMIT 1
    `,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function findUserByEmployeeId(
  employeeId: string,
): Promise<UserRecord | null> {
  const result = await pool.query<UserRecord>(
    `
      SELECT
        u.id,
        u.employee_id,
        e.employee_code,
        e.first_name,
        e.last_name,
        u.username,
        u.account_status,
        u.must_change_password,
        u.last_login_at,
        u.password_changed_at,
        COALESCE(
          ARRAY_AGG(DISTINCT r.name)
            FILTER (WHERE r.name IS NOT NULL),
          ARRAY[]::varchar[]
        ) AS roles,
        u.created_at,
        u.updated_at
      FROM users u
      INNER JOIN employees e ON e.id = u.employee_id
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      WHERE u.employee_id = $1
      GROUP BY u.id, e.id
      LIMIT 1
    `,
    [employeeId],
  );

  return result.rows[0] ?? null;
}

export async function findUsers(
  filters: UserListFilters,
): Promise<UserListResult> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (filters.search) {
    values.push(`%${filters.search}%`);
    const index = values.length;

    conditions.push(`(
      u.username ILIKE $${index}
      OR e.employee_code ILIKE $${index}
      OR e.first_name ILIKE $${index}
      OR e.last_name ILIKE $${index}
      OR CONCAT(e.first_name, ' ', e.last_name) ILIKE $${index}
    )`);
  }

  if (filters.account_status) {
    values.push(filters.account_status);
    conditions.push(`u.account_status = $${values.length}`);
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

  const countResult = await pool.query<CountRecord>(
    `
      SELECT COUNT(*) AS total
      FROM users u
      INNER JOIN employees e ON e.id = u.employee_id
      ${whereClause}
    `,
    values,
  );

  const total = Number(countResult.rows[0]?.total ?? 0);
  const offset = (filters.page - 1) * filters.limit;

  const dataValues = [...values, filters.limit, offset];

  const result = await pool.query<UserRecord>(
    `
      SELECT
        u.id,
        u.employee_id,
        e.employee_code,
        e.first_name,
        e.last_name,
        u.username,
        u.account_status,
        u.must_change_password,
        u.last_login_at,
        u.password_changed_at,
        COALESCE(
          ARRAY_AGG(DISTINCT r.name)
            FILTER (WHERE r.name IS NOT NULL),
          ARRAY[]::varchar[]
        ) AS roles,
        u.created_at,
        u.updated_at
      FROM users u
      INNER JOIN employees e ON e.id = u.employee_id
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      ${whereClause}
      GROUP BY u.id, e.id
      ORDER BY u.created_at DESC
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

export async function createUser(
  employeeId: string,
  username: string,
  passwordHash: string,
): Promise<string> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const employeeResult = await client.query(
      `SELECT id FROM employees WHERE id = $1 FOR UPDATE`,
      [employeeId],
    );

    if (employeeResult.rowCount !== 1) {
      throw new Error("EMPLOYEE_NOT_FOUND");
    }

    const existingUser = await client.query(
      `SELECT id FROM users WHERE employee_id = $1`,
      [employeeId],
    );

    if (existingUser.rowCount) {
      throw new Error("EMPLOYEE_USER_EXISTS");
    }

    const usernameResult = await client.query(
      `
        SELECT id
        FROM users
        WHERE LOWER(username) = LOWER($1)
      `,
      [username],
    );

    if (usernameResult.rowCount) {
      throw new Error("USERNAME_EXISTS");
    }

    const roleResult = await client.query<{ id: string }>(
      `SELECT id FROM roles WHERE name = 'EMPLOYEE' LIMIT 1`,
    );

    const employeeRoleId = roleResult.rows[0]?.id;

    if (!employeeRoleId) {
      throw new Error("EMPLOYEE_ROLE_NOT_FOUND");
    }

    const userResult = await client.query<{ id: string }>(
      `
        INSERT INTO users (
          employee_id,
          username,
          password_hash,
          account_status,
          must_change_password,
          password_changed_at
        )
        VALUES ($1, $2, $3, 'ACTIVE', TRUE, NOW())
        RETURNING id
      `,
      [employeeId, username, passwordHash],
    );

    const userId = userResult.rows[0]?.id;

    if (!userId) {
      throw new Error("USER_CREATE_FAILED");
    }

    await client.query(
      `
        INSERT INTO user_roles (user_id, role_id)
        VALUES ($1, $2)
      `,
      [userId, employeeRoleId],
    );

    await client.query("COMMIT");

    return userId;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function updateUsername(
  userId: string,
  username: string,
): Promise<boolean> {
  const result = await pool.query(
    `
      UPDATE users
      SET username = $1,
          updated_at = NOW()
      WHERE id = $2
      RETURNING id
    `,
    [username, userId],
  );

  return result.rowCount === 1;
}

export async function updateAccountStatus(
  userId: string,
  status: AccountStatus,
): Promise<boolean> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `
        UPDATE users
        SET account_status = $1,
            updated_at = NOW()
        WHERE id = $2
        RETURNING id
      `,
      [status, userId],
    );

    if (result.rowCount !== 1) {
      await client.query("ROLLBACK");
      return false;
    }

    if (status !== "ACTIVE") {
      await client.query(
        `
          UPDATE user_sessions
          SET revoked_at = NOW()
          WHERE user_id = $1
            AND revoked_at IS NULL
        `,
        [userId],
      );
    }

    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function resetPassword(
  userId: string,
  passwordHash: string,
): Promise<boolean> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `
        UPDATE users
        SET password_hash = $1,
            must_change_password = TRUE,
            password_changed_at = NOW(),
            updated_at = NOW()
        WHERE id = $2
        RETURNING id
      `,
      [passwordHash, userId],
    );

    if (result.rowCount !== 1) {
      await client.query("ROLLBACK");
      return false;
    }

    await client.query(
      `
        UPDATE user_sessions
        SET revoked_at = NOW()
        WHERE user_id = $1
          AND revoked_at IS NULL
      `,
      [userId],
    );

    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function replaceUserRoles(
  userId: string,
  roleIds: string[],
  actorRoles: string[] = [],
): Promise<boolean> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const userResult = await client.query(
      `SELECT id FROM users WHERE id = $1 FOR UPDATE`,
      [userId],
    );

    if (userResult.rowCount !== 1) {
      await client.query("ROLLBACK");
      return false;
    }

    const roleResult = await client.query<{ id: string }>(
      `
        SELECT id
        FROM roles
        WHERE id = ANY($1::uuid[])
      `,
      [roleIds],
    );

    if (roleResult.rowCount !== roleIds.length) {
      throw new Error("INVALID_ROLE_IDS");
    }

    const superAdminRole = await client.query<{ id: string }>(
      `SELECT id FROM roles WHERE name = 'SUPER_ADMIN' LIMIT 1`,
    );
    if (
      superAdminRole.rows[0] &&
      roleIds.includes(superAdminRole.rows[0].id) &&
      !actorRoles.includes("SUPER_ADMIN")
    ) {
      throw new Error("SUPER_ADMIN_ROLE_ASSIGNMENT_FORBIDDEN");
    }

    const employeeRoleResult = await client.query<{ id: string }>(
      `SELECT id FROM roles WHERE name = 'EMPLOYEE' LIMIT 1`,
    );

    const employeeRoleId = employeeRoleResult.rows[0]?.id;

    if (!employeeRoleId) {
      throw new Error("EMPLOYEE_ROLE_NOT_FOUND");
    }

    const finalRoleIds = [...new Set([...roleIds, employeeRoleId])];

    await client.query(
      `DELETE FROM user_roles WHERE user_id = $1`,
      [userId],
    );

    for (const roleId of finalRoleIds) {
      await client.query(
        `
          INSERT INTO user_roles (user_id, role_id)
          VALUES ($1, $2)
        `,
        [userId, roleId],
      );
    }

    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function findUserSessions(
  userId: string,
): Promise<UserSessionRecord[]> {
  const result = await pool.query<UserSessionRecord>(
    `
      SELECT
        id,
        created_at,
        expires_at,
        revoked_at,
        host(ip_address) AS ip_address,
        user_agent
      FROM user_sessions
      WHERE user_id = $1
      ORDER BY created_at DESC
    `,
    [userId],
  );

  return result.rows;
}

export async function revokeUserSession(
  userId: string,
  sessionId: string,
): Promise<boolean> {
  const result = await pool.query(
    `
      UPDATE user_sessions
      SET revoked_at = NOW()
      WHERE id = $1
        AND user_id = $2
        AND revoked_at IS NULL
      RETURNING id
    `,
    [sessionId, userId],
  );

  return result.rowCount === 1;
}
