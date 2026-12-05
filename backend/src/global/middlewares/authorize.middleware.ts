import type { RequestHandler } from "express";

export function authorize(
  requiredPermission: string,
): RequestHandler {
  return (req, res, next) => {
    if (!req.auth) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const hasPermission =
      req.auth.permissions.includes(requiredPermission);

    if (!hasPermission) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action",
        required_permission: requiredPermission,
      });
      return;
    }

    next();
  };
}