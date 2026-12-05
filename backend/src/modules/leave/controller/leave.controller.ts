
import type { RequestHandler } from "express";

import {
  allocateLeaveBalanceSchema,
  createLeaveApplicationSchema,
  createLeaveTypeSchema,
  leaveApplicationListQuerySchema,
  leaveYearQuerySchema,
  reviewLeaveApplicationSchema,
  updateLeaveTypeSchema,
} from "../../../global/validation/leave.validation.js";

import {
  getEmployeeAccessContext,
} from "../../../global/authorization/employee-access.js";

import {
  LeaveServiceError,
  allocateLeaveBalance,
  applyForLeave,
  approveLeaveApplication,
  cancelLeaveApplication,
  cancelApprovedLeaveApplication,
  createLeaveType,
  getActiveLeaveTypes,
  getEmployeeLeaveBalances,
  getEmployeeLeaveTransactions,
  getLeaveApplicationById,
  getLeaveApplications,
  getLeaveTypeById,
  getLeaveTypes,
  rejectLeaveApplication,
  updateLeaveType,
} from "../service/leave.service.js";

const sendError = (
  res: Parameters<RequestHandler>[1],
  error: unknown
) => {
  if (error instanceof LeaveServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  if (error instanceof Error) {
    const validationMessages: Record<string, string> = {
      INVALID_DATE: "Invalid date provided",
      INVALID_DATE_RANGE: "Invalid leave date range",
      LEAVE_TYPE_CODE_ALREADY_EXISTS: "Leave type code already exists",
      REJECTION_REASON_REQUIRED: "Rejection reason is required",
    };

    const message = validationMessages[error.message];

    if (message) {
      res.status(400).json({
        success: false,
        message,
      });
      return;
    }

    if (error.message.includes("duplicate key")) {
      res.status(409).json({
        success: false,
        message: "A record with this value already exists",
      });
      return;
    }
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};

const getParamId = (
  value: string | string[] | undefined
): string | null => {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  return value;
};


// =========================================================
// Leave type controllers
// =========================================================

export const getLeaveTypesController: RequestHandler =
  async (_req, res) => {
    try {
      const data = await getLeaveTypes();

      res.status(200).json({
        success: true,
        message: "Leave types retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getActiveLeaveTypesController: RequestHandler =
  async (_req, res) => {
    try {
      const data = await getActiveLeaveTypes();

      res.status(200).json({
        success: true,
        message: "Active leave types retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getLeaveTypeByIdController: RequestHandler =
  async (req, res) => {
    try {
      const id = getParamId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Valid leave type ID is required",
        });
        return;
      }

      const data = await getLeaveTypeById(id);

      res.status(200).json({
        success: true,
        message: "Leave type retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const createLeaveTypeController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = createLeaveTypeSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const data = await createLeaveType(parsed.data);

      res.status(201).json({
        success: true,
        message: "Leave type created successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const updateLeaveTypeController: RequestHandler =
  async (req, res) => {
    try {
      const id = getParamId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Valid leave type ID is required",
        });
        return;
      }

      const parsed = updateLeaveTypeSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const data = await updateLeaveType(id, parsed.data);

      res.status(200).json({
        success: true,
        message: "Leave type updated successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };


// =========================================================
// Employee balance controllers
// =========================================================

export const getMyLeaveBalancesController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = leaveYearQuerySchema.safeParse(req.query);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid year",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const year = parsed.data.year ?? new Date().getFullYear();

      const data = await getEmployeeLeaveBalances(
        req.auth!.employee_id,
        year
      );

      res.status(200).json({
        success: true,
        message: "Leave balances retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getMyLeaveTransactionsController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = leaveYearQuerySchema.safeParse(req.query);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid year",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const year = parsed.data.year ?? new Date().getFullYear();

      const data = await getEmployeeLeaveTransactions(
        req.auth!.employee_id,
        year
      );

      res.status(200).json({
        success: true,
        message: "Leave transactions retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const allocateLeaveBalanceController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = allocateLeaveBalanceSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const data = await allocateLeaveBalance(
        parsed.data,
        req.auth!.user_id
      );

      res.status(201).json({
        success: true,
        message: "Leave balance allocated successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };


// =========================================================
// Application controllers
// =========================================================

export const applyForLeaveController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = createLeaveApplicationSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const data = await applyForLeave(
        req.auth!.employee_id,
        req.auth!.user_id,
        parsed.data
      );

      res.status(201).json({
        success: true,
        message: "Leave application submitted successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getLeaveApplicationsController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = leaveApplicationListQuerySchema.safeParse(req.query);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid query parameters",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const {
        page,
        limit,
        ...filters
      } = parsed.data;

      const data = await getLeaveApplications(
        page,
        limit,
        filters,
        getEmployeeAccessContext(req.auth!)
      );

      res.status(200).json({
        success: true,
        message: "Leave applications retrieved successfully",
        ...data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getLeaveApplicationByIdController: RequestHandler =
  async (req, res) => {
    try {
      const id = getParamId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Valid leave application ID is required",
        });
        return;
      }

      const data = await getLeaveApplicationById(
        id,
        getEmployeeAccessContext(req.auth!)
      );

      res.status(200).json({
        success: true,
        message: "Leave application retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const approveLeaveApplicationController: RequestHandler =
  async (req, res) => {
    try {
      const id = getParamId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Valid leave application ID is required",
        });
        return;
      }

      const data = await approveLeaveApplication(
        id,
        req.auth!.user_id
      );

      res.status(200).json({
        success: true,
        message: "Leave application approved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const rejectLeaveApplicationController: RequestHandler =
  async (req, res) => {
    try {
      const id = getParamId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Valid leave application ID is required",
        });
        return;
      }

      const parsed = reviewLeaveApplicationSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const data = await rejectLeaveApplication(
        id,
        req.auth!.user_id,
        parsed.data.rejection_reason
      );

      res.status(200).json({
        success: true,
        message: "Leave application rejected successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const cancelLeaveApplicationController: RequestHandler =
  async (req, res) => {
    try {
      const id = getParamId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Valid leave application ID is required",
        });
        return;
      }

      const data = await cancelLeaveApplication(
        id,
        req.auth!.employee_id
      );

      res.status(200).json({
        success: true,
        message: "Leave application cancelled successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const cancelApprovedLeaveApplicationController: RequestHandler =
  async (req, res) => {
    try {
      const id = getParamId(req.params.id);
      if (!id) {
        res.status(400).json({ success: false, message: "Valid leave application ID is required" });
        return;
      }

      const data = await cancelApprovedLeaveApplication(id, req.auth!.user_id);
      res.status(200).json({
        success: true,
        message: "Approved leave application cancelled successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };
