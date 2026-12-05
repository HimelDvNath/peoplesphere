
import { pool } from "../../../config/database.js";

import type {
  AuthenticatedUser,
  CreatedSession,
  LoginUserRecord,
  RotatedSession,
} from "../types/auth.types.js";

/**
 * Find user by username.
 */
export async function findUserByUsername(
  username: string,
): Promise<LoginUserRecord | null> {
  const result = await pool.query<LoginUserRecord>(
    `
      SELECT
        u.id,
        u.employee_id,
        u.username,
        u.password_hash,
        u.account_status,
        u.must_change_password,
        e.first_name,
        e.last_name
      FROM users u
      INNER JOIN employees e
        ON e.id = u.employee_id
      WHERE LOWER(u.username) = LOWER($1)
      LIMIT 1
    `,
    [username],
  );

  return result.rows[0] ?? null;
}

/**
 * Find active user for password change.
 */
export async function findUserByIdForPasswordChange(
  userId: string,
): Promise<{
  id: string;
  password_hash: string | null;
} | null> {
  const result = await pool.query<{
    id: string;
    password_hash: string | null;
  }>(
    `
      SELECT
        id,
        password_hash
      FROM users
      WHERE id = $1
        AND account_status = 'ACTIVE'
      LIMIT 1
    `,
    [userId],
  );

  return result.rows[0] ?? null;
}

/**
 * Update user's last login timestamp.
 */
export async function updateUserLastLoginAt(
  userId: string,
): Promise<void> {
  await pool.query(
    `
      UPDATE users
      SET
        last_login_at = NOW(),
        updated_at = NOW()
      WHERE id = $1
        AND account_status = 'ACTIVE'
    `,
    [userId],
  );
}

/**
 * Create a new user session.
 */
export async function createUserSession(
  userId: string,
  refreshTokenHash: string,
  expiresAt: Date,
  ipAddress: string | null,
  userAgent: string | null,
): Promise<CreatedSession> {
  const result = await pool.query<CreatedSession>(
    `
      INSERT INTO user_sessions (
        user_id,
        refresh_token_hash,
        expires_at,
        ip_address,
        user_agent
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING
        id,
        user_id,
        expires_at
    `,
    [
      userId,
      refreshTokenHash,
      expiresAt,
      ipAddress,
      userAgent,
    ],
  );

  return result.rows[0]!;
}

/**
 * Rotate refresh token.
 *
 * The existing session ID remains unchanged.
 * The old refresh token hash is replaced with the new hash.
 */
export async function rotateRefreshSession(
  oldTokenHash: string,
  newTokenHash: string,
  expiresAt: Date,
): Promise<RotatedSession | null> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const sessionResult = await client.query<RotatedSession>(
      `
        SELECT
          s.id,
          s.user_id,
          u.account_status
        FROM user_sessions s
        INNER JOIN users u
          ON u.id = s.user_id
        WHERE s.refresh_token_hash = $1
          AND s.revoked_at IS NULL
          AND s.expires_at > NOW()
          AND u.account_status = 'ACTIVE'
        FOR UPDATE OF s
      `,
      [oldTokenHash],
    );

    const session = sessionResult.rows[0];

    if (!session) {
      await client.query("ROLLBACK");
      return null;
    }

    const updateResult = await client.query(
      `
        UPDATE user_sessions
        SET
          refresh_token_hash = $1,
          expires_at = $2
        WHERE id = $3
          AND revoked_at IS NULL
      `,
      [
        newTokenHash,
        expiresAt,
        session.id,
      ],
    );

    if (updateResult.rowCount !== 1) {
      await client.query("ROLLBACK");
      return null;
    }

    await client.query("COMMIT");

    return session;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Find authenticated user with roles and permissions.
 *
 * Used by authenticate middleware.
 */
export async function findAuthenticatedUser(
  userId: string,
  sessionId: string,
): Promise<AuthenticatedUser | null> {
  const result = await pool.query<AuthenticatedUser>(
    `
      SELECT
        u.id AS user_id,
        u.employee_id,
        u.username,
        u.account_status,
        u.must_change_password,
        e.first_name,
        e.last_name,
        s.id AS session_id,

        COALESCE(
          ARRAY_AGG(DISTINCT r.name)
            FILTER (WHERE r.name IS NOT NULL),
          ARRAY[]::varchar[]
        ) AS roles,

        COALESCE(
          ARRAY_AGG(DISTINCT p.name)
            FILTER (WHERE p.name IS NOT NULL),
          ARRAY[]::varchar[]
        ) AS permissions

      FROM users u

      INNER JOIN employees e
        ON e.id = u.employee_id

      INNER JOIN user_sessions s
        ON s.user_id = u.id

      LEFT JOIN user_roles ur
        ON ur.user_id = u.id

      LEFT JOIN roles r
        ON r.id = ur.role_id

      LEFT JOIN role_permissions rp
        ON rp.role_id = r.id

      LEFT JOIN permissions p
        ON p.id = rp.permission_id

      WHERE u.id = $1
        AND s.id = $2
        AND s.revoked_at IS NULL
        AND s.expires_at > NOW()
        AND u.account_status = 'ACTIVE'

      GROUP BY
        u.id,
        e.id,
        s.id
    `,
    [userId, sessionId],
  );

  return result.rows[0] ?? null;
}

/**
 * Revoke session using refresh token hash.
 */
export async function revokeSessionByRefreshHash(
  refreshTokenHash: string,
): Promise<void> {
  await pool.query(
    `
      UPDATE user_sessions
      SET revoked_at = NOW()
      WHERE refresh_token_hash = $1
        AND revoked_at IS NULL
    `,
    [refreshTokenHash],
  );
}

/**
 * Revoke all active sessions of a user.
 *
 * Optionally preserve the current session.
 */
export async function revokeUserSessions(
  userId: string,
  exceptSessionId?: string,
): Promise<void> {
  await pool.query(
    `
      UPDATE user_sessions
      SET revoked_at = NOW()
      WHERE user_id = $1
        AND revoked_at IS NULL
        AND (
          $2::uuid IS NULL
          OR id <> $2::uuid
        )
    `,
    [
      userId,
      exceptSessionId ?? null,
    ],
  );
}

/**
 * Update password and revoke all other sessions.
 *
 * Current session remains active.
 */
export async function updateUserPassword(
  userId: string,
  passwordHash: string,
  currentSessionId: string,
): Promise<boolean> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `
        UPDATE users
        SET
          password_hash = $1,
          must_change_password = FALSE,
          password_changed_at = NOW(),
          updated_at = NOW()
        WHERE id = $2
          AND account_status = 'ACTIVE'
      `,
      [
        passwordHash,
        userId,
      ],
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
          AND id <> $2
          AND revoked_at IS NULL
      `,
      [
        userId,
        currentSessionId,
      ],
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
