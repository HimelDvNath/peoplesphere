
import type { RequestHandler } from "express";

import * as dashboardService from "../service/dashboard.service.js";

import {
  dashboardQuerySchema,
} from "../../../global/validation/dashboard.validation.js";

function sendError(
  res: Parameters<RequestHandler>[1],
  error: unknown
) {
  if (error instanceof dashboardService.DashboardServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  console.error("Dashboard controller error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}

export const getDashboardSummaryController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = dashboardQuerySchema.safeParse(req.query);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid dashboard filters",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const auth = req.auth;

      if (!auth) {
        res.status(401).json({
          success: false,
          message: "Unauthenticated user",
        });
        return;
      }

      if (!auth.employee_id) {
        res.status(400).json({
          success: false,
          message: "Employee profile is not linked to this user account",
        });
        return;
      }

      const result = await dashboardService.getDashboardSummary(
        {
          user_id: auth.user_id,
          employee_id: auth.employee_id,
          roles: auth.roles,
        },
        parsed.data.upcoming_days
      );

      res.status(200).json({
        success: true,
        message: "Dashboard data retrieved successfully",
        data: result,
      });
    } catch (error) {
      sendError(res, error);
    }
  };
