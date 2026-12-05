import type {
  CookieOptions,
  RequestHandler,
  Response,
} from "express";

import { authConfig } from "../../../config/auth.config.js";

import {
  changePassword,
  login,
  logout,
  refreshAccessToken,
  AuthServiceError,
} from "../service/auth.service.js";

import {
  changePasswordSchema,
  loginSchema,
} from "../../../global/validation/auth.validation.js";

const accessCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/v1",
};

const refreshCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/v1/auth",
};

function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
): void {
  res.cookie(
    authConfig.cookieName.access,
    accessToken,
    {
      ...accessCookieOptions,
      maxAge: 15 * 60 * 1000,
    },
  );

  res.cookie(
    authConfig.cookieName.refresh,
    refreshToken,
    {
      ...refreshCookieOptions,
      maxAge:
        authConfig.refreshTokenExpiresDays *
        24 *
        60 *
        60 *
        1000,
    },
  );
}

function clearAuthCookies(res: Response): void {
  res.clearCookie(
    authConfig.cookieName.access,
    accessCookieOptions,
  );

  res.clearCookie(
    authConfig.cookieName.refresh,
    refreshCookieOptions,
  );
}

function handleAuthError(
  error: unknown,
  res: Response,
): void {
  if (error instanceof AuthServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}

export const loginController: RequestHandler =
  async (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const result = await login(
        parsed.data,
        req.ip ?? null,
        req.get("user-agent") ?? null,
      );

      setAuthCookies(
        res,
        result.accessToken,
        result.refreshToken,
      );

      res.status(200).json({
        success: true,
        message: "Login successful",
        data: {
          user: result.user,
        },
      });
    } catch (error) {
      if (error instanceof AuthServiceError) {
        handleAuthError(error, res);
        return;
      }

      next(error);
    }
  };

export const refreshTokenController: RequestHandler =
  async (req, res, next) => {
    try {
      const refreshToken = req.cookies?.[
        authConfig.cookieName.refresh
      ];

      if (typeof refreshToken !== "string") {
        clearAuthCookies(res);

        res.status(401).json({
          success: false,
          message: "Refresh token is required",
        });
        return;
      }

      const result = await refreshAccessToken(refreshToken);

      setAuthCookies(
        res,
        result.accessToken,
        result.refreshToken,
      );

      res.status(200).json({
        success: true,
        message: "Token refreshed successfully",
      });
    } catch (error) {
      clearAuthCookies(res);

      if (error instanceof AuthServiceError) {
        handleAuthError(error, res);
        return;
      }

      next(error);
    }
  };

export const logoutController: RequestHandler =
  async (req, res, next) => {
    try {
      const refreshToken = req.cookies?.[
        authConfig.cookieName.refresh
      ];

      await logout(
        typeof refreshToken === "string"
          ? refreshToken
          : undefined,
      );

      clearAuthCookies(res);

      res.status(200).json({
        success: true,
        message: "Logout successful",
      });
    } catch (error) {
      next(error);
    }
  };

export const getCurrentUserController: RequestHandler =
  (req, res) => {
    if (!req.auth) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Current user retrieved successfully",
      data: {
        user: req.auth,
      },
    });
  };

export const changePasswordController: RequestHandler =
  async (req, res, next) => {
    try {
      if (!req.auth) {
        res.status(401).json({
          success: false,
          message: "Authentication required",
        });
        return;
      }

      const parsed = changePasswordSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      await changePassword(
        req.auth.user_id,
        req.auth.session_id,
        parsed.data,
      );

      res.status(200).json({
        success: true,
        message: "Password changed successfully",
      });
    } catch (error) {
      if (error instanceof AuthServiceError) {
        handleAuthError(error, res);
        return;
      }

      next(error);
    }
  };