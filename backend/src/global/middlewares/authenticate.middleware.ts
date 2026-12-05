import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";

import { authConfig } from "../../config/auth.config.js";
import { findAuthenticatedUser } from "../../modules/auth/repository/auth.repository.js";

export const authenticate: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const cookieToken = req.cookies?.[
      authConfig.cookieName.access
    ];

    const authorizationHeader = req.headers.authorization;

    const bearerToken =
      authorizationHeader?.startsWith("Bearer ")
        ? authorizationHeader.slice(7)
        : undefined;

    const token =
      typeof cookieToken === "string"
        ? cookieToken
        : bearerToken;

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    let decoded: jwt.JwtPayload;

    try {
      const verified = jwt.verify(
        token,
        authConfig.accessTokenSecret,
        {
          algorithms: ["HS256"],
          issuer: authConfig.issuer,
          audience: authConfig.audience,
        },
      );

      if (typeof verified === "string") {
        throw new Error("Invalid token payload");
      }

      decoded = verified;
    } catch {
      res.status(401).json({
        success: false,
        message: "Invalid or expired access token",
      });
      return;
    }

    if (
      typeof decoded.sub !== "string" ||
      typeof decoded.sid !== "string"
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid access token payload",
      });
      return;
    }

    const user = await findAuthenticatedUser(
      decoded.sub,
      decoded.sid,
    );

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Session expired or revoked. Please login again.",
      });
      return;
    }

    req.auth = user;

    next();
  } catch (error) {
    next(error);
  }
};