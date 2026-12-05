import type { SignOptions } from "jsonwebtoken";

function getRequiredSecret(name: string): string {
  const value = process.env[name];

  if (!value || value.length < 32) {
    throw new Error(
      `${name} must be configured and contain at least 32 characters`,
    );
  }

  return value;
}

const accessTokenExpiresIn = (
  process.env.ACCESS_TOKEN_EXPIRES_IN || "15m"
) as NonNullable<SignOptions["expiresIn"]>;

const refreshTokenExpiresDays = Number(
  process.env.REFRESH_TOKEN_EXPIRES_DAYS || 7,
);

if (
  !Number.isInteger(refreshTokenExpiresDays) ||
  refreshTokenExpiresDays <= 0
) {
  throw new Error(
    "REFRESH_TOKEN_EXPIRES_DAYS must be a positive integer",
  );
}

export const authConfig = {
  accessTokenSecret: getRequiredSecret("JWT_ACCESS_SECRET"),
  issuer: process.env.JWT_ISSUER || "peoplesphere",
  audience: process.env.JWT_AUDIENCE || "peoplesphere-client",
  accessTokenExpiresIn,
  refreshTokenExpiresDays,
  cookieName: {
    access: "ps_access",
    refresh: "ps_refresh",
  },
};