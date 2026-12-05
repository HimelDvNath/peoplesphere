
import { createHash, randomBytes } from "node:crypto";
import { compare, hash } from "bcryptjs";
import jwt from "jsonwebtoken";

import { authConfig } from "../../../config/auth.config.js";

import {
  createUserSession,
  findUserByUsername,
  findUserByIdForPasswordChange,
  updateUserLastLoginAt,
  rotateRefreshSession,
  revokeSessionByRefreshHash,
  updateUserPassword,
} from "../repository/auth.repository.js";

import type {
  AuthTokenPayload,
  ChangePasswordInput,
  LoginInput,
} from "../types/auth.types.js";

/**
 * Auth service error.
 */
export class AuthServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "AuthServiceError";
  }
}

/**
 * Hash refresh token using SHA-256.
 *
 * Only the hash is stored in the database.
 */
function hashRefreshToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

/**
 * Generate secure random refresh token.
 */
function generateRefreshToken(): string {
  return randomBytes(64).toString("base64url");
}

/**
 * Generate JWT access token.
 */

function generateAccessToken(
  userId: string,
  sessionId: string,
): string {
  const payload: AuthTokenPayload = {
    sub: userId,
    sid: sessionId,
  };

  const options: jwt.SignOptions = {
    algorithm: "HS256",
    expiresIn: authConfig.accessTokenExpiresIn,
    issuer: authConfig.issuer,
    audience: authConfig.audience,
  };

  return jwt.sign(
    payload,
    authConfig.accessTokenSecret,
    options,
  );
}

/**
 * Calculate refresh token expiry.
 */
function getRefreshExpiry(): Date {
  return new Date(
    Date.now() +
      authConfig.refreshTokenExpiresDays *
        24 *
        60 *
        60 *
        1000,
  );
}

/**
 * Login.
 */
export async function login(
  input: LoginInput,
  ipAddress: string | null,
  userAgent: string | null,
) {
  const user = await findUserByUsername(input.username);

  if (!user || !user.password_hash) {
    throw new AuthServiceError(
      "Invalid username or password",
      401,
    );
  }

  if (user.account_status !== "ACTIVE") {
    throw new AuthServiceError(
      "Your account is not active. Please contact HR or Admin.",
      403,
    );
  }

  const passwordMatches = await compare(
    input.password,
    user.password_hash,
  );

  if (!passwordMatches) {
    throw new AuthServiceError(
      "Invalid username or password",
      401,
    );
  }

  const refreshToken = generateRefreshToken();

  const refreshTokenHash =
    hashRefreshToken(refreshToken);

  const expiresAt = getRefreshExpiry();

  const session = await createUserSession(
    user.id,
    refreshTokenHash,
    expiresAt,
    ipAddress,
    userAgent,
  );

  await updateUserLastLoginAt(user.id);

  const accessToken = generateAccessToken(
    user.id,
    session.id,
  );

  return {
    accessToken,
    refreshToken,

    user: {
      id: user.id,
      employee_id: user.employee_id,
      username: user.username,
      first_name: user.first_name,
      last_name: user.last_name,
      account_status: user.account_status,
      must_change_password: user.must_change_password,
    },
  };
}

/**
 * Refresh access token.
 *
 * Old refresh token is invalidated by rotation.
 */
export async function refreshAccessToken(
  currentRefreshToken: string,
) {
  const newRefreshToken = generateRefreshToken();

  const newRefreshTokenHash =
    hashRefreshToken(newRefreshToken);

  const session = await rotateRefreshSession(
    hashRefreshToken(currentRefreshToken),
    newRefreshTokenHash,
    getRefreshExpiry(),
  );

  if (!session) {
    throw new AuthServiceError(
      "Refresh token is invalid, expired or revoked",
      401,
    );
  }

  const accessToken = generateAccessToken(
    session.user_id,
    session.id,
  );

  return {
    accessToken,
    refreshToken: newRefreshToken,
  };
}

/**
 * Logout.
 *
 * Revoke current session using refresh token.
 */
export async function logout(
  refreshToken: string | undefined,
): Promise<void> {
  if (!refreshToken) {
    return;
  }

  await revokeSessionByRefreshHash(
    hashRefreshToken(refreshToken),
  );
}

/**
 * Change password.
 *
 * Current session remains active.
 * All other sessions are revoked.
 */
export async function changePassword(
  userId: string,
  sessionId: string,
  input: ChangePasswordInput,
): Promise<void> {
  const user = await findUserByIdForPasswordChange(userId);

  if (!user || !user.password_hash) {
    throw new AuthServiceError(
      "User not found",
      404,
    );
  }

  const passwordMatches = await compare(
    input.current_password,
    user.password_hash,
  );

  if (!passwordMatches) {
    throw new AuthServiceError(
      "Current password is incorrect",
      400,
    );
  }

  const passwordHash = await hash(
    input.new_password,
    12,
  );

  const updated = await updateUserPassword(
    userId,
    passwordHash,
    sessionId,
  );

  if (!updated) {
    throw new AuthServiceError(
      "Unable to update password",
      400,
    );
  }
}
