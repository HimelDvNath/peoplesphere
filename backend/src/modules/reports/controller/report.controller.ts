
import type { RequestHandler } from "express";

import * as reportService from "../service/report.service.js";

import {
  employeeReportFiltersSchema,
  monthlyJoiningReportSchema,
} from "../../../global/validation/report.validation.js";

function sendError(
  res: Parameters<RequestHandler>[1],
  error: unknown
) {
  if (error instanceof reportService.ReportServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  console.error("Report controller error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}

function getReportContext(
  req: Parameters<RequestHandler>[0]
) {
  const auth = req.auth;

  if (!auth) {
    return null;
  }

  return {
    user_id: auth.user_id,
    employee_id: auth.employee_id,
    roles: auth.roles,
  };
}

export const getEmployeeHeadcountReportController: RequestHandler =
  async (req, res) => {
    try {
      const context = getReportContext(req);

      if (!context) {
        res.status(401).json({
          success: false,
          message: "Unauthenticated user",
        });
        return;
      }

      const parsed = employeeReportFiltersSchema.safeParse(
        req.query
      );

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid report filters",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const filters = {
        ...(parsed.data.from_date !== undefined
          ? { from_date: parsed.data.from_date }
          : {}),
        ...(parsed.data.to_date !== undefined
          ? { to_date: parsed.data.to_date }
          : {}),
        ...(parsed.data.department_id !== undefined
          ? { department_id: parsed.data.department_id }
          : {}),
      };

      const data =
        await reportService.getEmployeeHeadcountReport(
          context,
          filters
        );

      res.status(200).json({
        success: true,
        message: "Employee headcount report retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getEmployeeDirectoryReportController: RequestHandler =
  async (req, res) => {
    try {
      const context = getReportContext(req);

      if (!context) {
        res.status(401).json({
          success: false,
          message: "Unauthenticated user",
        });
        return;
      }

      const parsed = employeeReportFiltersSchema.safeParse(
        req.query
      );

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid report filters",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const filters = {
        ...(parsed.data.from_date !== undefined
          ? { from_date: parsed.data.from_date }
          : {}),
        ...(parsed.data.to_date !== undefined
          ? { to_date: parsed.data.to_date }
          : {}),
        ...(parsed.data.status !== undefined
          ? { status: parsed.data.status }
          : {}),
        ...(parsed.data.department_id !== undefined
          ? { department_id: parsed.data.department_id }
          : {}),
        page: parsed.data.page,
        limit: parsed.data.limit,
      };

      const data =
        await reportService.getEmployeeDirectoryReport(
          context,
          filters
        );

      res.status(200).json({
        success: true,
        message: "Employee directory report retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getDepartmentEmployeeReportController: RequestHandler =
  async (req, res) => {
    try {
      const context = getReportContext(req);

      if (!context) {
        res.status(401).json({
          success: false,
          message: "Unauthenticated user",
        });
        return;
      }

      const parsed = employeeReportFiltersSchema.safeParse(
        req.query
      );

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid report filters",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const filters = {
        ...(parsed.data.from_date !== undefined
          ? { from_date: parsed.data.from_date }
          : {}),
        ...(parsed.data.to_date !== undefined
          ? { to_date: parsed.data.to_date }
          : {}),
        ...(parsed.data.status !== undefined
          ? { status: parsed.data.status }
          : {}),
        ...(parsed.data.department_id !== undefined
          ? { department_id: parsed.data.department_id }
          : {}),
      };

      const data =
        await reportService.getDepartmentEmployeeReport(
          context,
          filters
        );

      res.status(200).json({
        success: true,
        message: "Department employee report retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getMonthlyJoiningReportController: RequestHandler =
  async (req, res) => {
    try {
      const context = getReportContext(req);

      if (!context) {
        res.status(401).json({
          success: false,
          message: "Unauthenticated user",
        });
        return;
      }

      const parsed = monthlyJoiningReportSchema.safeParse(
        req.query
      );

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid report filters",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const filters = {
        ...(parsed.data.from_date !== undefined
          ? { from_date: parsed.data.from_date }
          : {}),
        ...(parsed.data.to_date !== undefined
          ? { to_date: parsed.data.to_date }
          : {}),
      };

      const data =
        await reportService.getMonthlyJoiningReport(
          context,
          filters
        );

      res.status(200).json({
        success: true,
        message: "Monthly joining report retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };
