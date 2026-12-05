import type { RequestHandler } from "express";

import {
    createAttendancePunchSchema,
    attendancePunchListQuerySchema,
} from "../../../global/validation/attendance.validation.js";

import { getEmployeeAccessContext } from "../../../global/authorization/employee-access.js";

import {
    createAttendancePunch,
    getAttendancePunchById,
    getAttendancePunches,
    getMyLatestAttendancePunch,
} from "../service/attendance.service.js";

// =========================================================
// Create attendance punch
// POST /attendance/punch
// =========================================================

export const createAttendancePunchController: RequestHandler = async (
    req,
    res,
    next,
) => {
    try {
        const parsed = createAttendancePunchSchema.safeParse(req.body);

        if (!parsed.success) {
            res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: parsed.error.flatten(),
            });
            return;
        }

        const auth = req.auth!;

        const result = await createAttendancePunch(
            auth.employee_id,
            auth.user_id,
            parsed.data,
        );

        switch (result.status) {
            case "CREATED": {
                res.status(201).json({
                    success: true,
                    message: "Attendance punch created successfully",
                    data: result.punch,
                });
                return;
            }

            case "DUPLICATE": {
                res.status(200).json({
                    success: true,
                    message: "This attendance punch has already been submitted",
                    data: result.punch,
                });
                return;
            }

            case "IDEMPOTENCY_CONFLICT": {
                res.status(409).json({
                    success: false,
                    message:
                        "This idempotency key was already used for a different punch type",
                });
                return;
            }

            case "EMPLOYEE_NOT_FOUND": {
                res.status(404).json({
                    success: false,
                    message: "Employee record not found",
                });
                return;
            }

            case "NO_ACTIVE_EMPLOYMENT": {
                res.status(403).json({
                    success: false,
                    message: "No active employment found for this employee",
                });
                return;
            }

            case "INVALID_SEQUENCE": {
                res.status(409).json({
                    success: false,
                    message: `Invalid punch sequence. Expected ${result.expected}`,
                    data: {
                        expected_punch_type: result.expected,
                        latest_punch: result.latestPunch,
                    },
                });
                return;
            }
        }
    } catch (error) {
        next(error);
    }
};

// =========================================================
// Get attendance punch list
// GET /attendance/punches
// =========================================================

export const getAttendancePunchesController: RequestHandler = async (
    req,
    res,
    next,
) => {
    try {
        const parsed = attendancePunchListQuerySchema.safeParse(req.query);

        if (!parsed.success) {
            res.status(400).json({
                success: false,
                message: "Invalid attendance query parameters",
                errors: parsed.error.flatten(),
            });
            return;
        }

        const { page, limit, employee_id, punch_type, from, to } = parsed.data;

        const filters = {
            ...(employee_id !== undefined && { employee_id }),
            ...(punch_type !== undefined && { punch_type }),
            ...(from !== undefined && { from }),
            ...(to !== undefined && { to }),
        };

        const result = await getAttendancePunches(
            page,
            limit,
            filters,
            getEmployeeAccessContext(req.auth!),
        );

        res.status(200).json({
            success: true,
            message: "Attendance punches retrieved successfully",
            data: result.punches,
            pagination: {
                page,
                limit,
                total: result.total,
                total_pages: Math.ceil(result.total / limit),
            },
        });
    } catch (error) {
        next(error);
    }
};

// =========================================================
// Get attendance punch details
// GET /attendance/punches/:id
// =========================================================

export const getAttendancePunchByIdController: RequestHandler =
  async (req, res, next) => {
    try {
      const id = req.params.id;

      if (typeof id !== "string" || !id.trim()) {
        res.status(400).json({
          success: false,
          message: "Valid attendance punch ID is required",
        });
        return;
      }

      const punch = await getAttendancePunchById(
        id,
        getEmployeeAccessContext(req.auth!)
      );

      if (!punch) {
        res.status(404).json({
          success: false,
          message: "Attendance punch not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: "Attendance punch retrieved successfully",
        data: punch,
      });
    } catch (error) {
      next(error);
    }
  };
// =========================================================
// Get logged-in employee's latest punch
// GET /attendance/me/latest
// =========================================================

export const getMyLatestAttendancePunchController: RequestHandler = async (
    req,
    res,
    next,
) => {
    try {
        const employeeId = req.auth!.employee_id;

        const punch = await getMyLatestAttendancePunch(employeeId);

        res.status(200).json({
            success: true,
            message: "Latest attendance punch retrieved successfully",
            data: punch,
        });
    } catch (error) {
        next(error);
    }
};
