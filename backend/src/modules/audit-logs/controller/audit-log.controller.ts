
import type { RequestHandler } from "express";

import * as auditLogService from "../service/audit-log.service.js";

import {
  auditLogFiltersSchema,
} from "../../../global/validation/audit-log.validation.js";

function sendError(
  res: Parameters<RequestHandler>[1],
  error: unknown
) {
  if (error instanceof auditLogService.AuditLogServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  console.error("Audit log controller error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}

function getParam(
  req: Parameters<RequestHandler>[0],
  name: string
): string | undefined {
  const value = req.params[name];

  return typeof value === "string" ? value : undefined;
}

export const getAuditLogsController: RequestHandler =
  async (req, res) => {
    try {
      if (!req.auth) {
        res.status(401).json({
          success: false,
          message: "Unauthenticated user",
        });
        return;
      }

      const parsed = auditLogFiltersSchema.safeParse(
        req.query
      );

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid audit log filters",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const filters = {
        ...(parsed.data.actor_user_id !== undefined
          ? { actor_user_id: parsed.data.actor_user_id }
          : {}),
        ...(parsed.data.action !== undefined
          ? { action: parsed.data.action }
          : {}),
        ...(parsed.data.module !== undefined
          ? { module: parsed.data.module }
          : {}),
        ...(parsed.data.entity_type !== undefined
          ? { entity_type: parsed.data.entity_type }
          : {}),
        ...(parsed.data.entity_id !== undefined
          ? { entity_id: parsed.data.entity_id }
          : {}),
        ...(parsed.data.from_date !== undefined
          ? { from_date: parsed.data.from_date }
          : {}),
        ...(parsed.data.to_date !== undefined
          ? { to_date: parsed.data.to_date }
          : {}),
        page: parsed.data.page,
        limit: parsed.data.limit,
      };

      const result = await auditLogService.getAuditLogs(
        filters
      );

      res.status(200).json({
        success: true,
        message: "Audit logs retrieved successfully",
        ...result,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getAuditLogByIdController: RequestHandler =
  async (req, res) => {
    try {
      if (!req.auth) {
        res.status(401).json({
          success: false,
          message: "Unauthenticated user",
        });
        return;
      }

      const id = getParam(req, "id");

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Audit log ID is required",
        });
        return;
      }

      const data = await auditLogService.getAuditLogById(id);

      res.status(200).json({
        success: true,
        message: "Audit log retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };
