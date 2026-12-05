
import type { RequestHandler } from "express";

import {
  assignStructureComponentsSchema,
  createPayrollRunSchema,
  createSalaryAssignmentSchema,
  createSalaryComponentSchema,
  createSalaryStructureSchema,
  payrollListQuerySchema,
  updatePayrollSettingSchema,
} from "../../../global/validation/payroll.validation.js";

import {
  PayrollServiceError,
  assignEmployeeSalary,
  cancelPayrollRun,
  configurePayrollSettings,
  createSalaryComponent,
  createSalaryStructure,
  finalizePayrollRun,
  generatePayroll,
  getEmployeeSalaryHistory,
  getMyPayslipById,
  getMyPayslips,
  getPayrollRunById,
  getPayrollRuns,
  getPayrollSettings,
  getSalaryComponents,
  getSalaryStructureComponents,
  getSalaryStructures,
  setSalaryStructureComponents,
} from "../service/payroll.service.js";

const sendError = (
  res: Parameters<RequestHandler>[1],
  error: unknown
) => {
  if (error instanceof PayrollServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  if (error instanceof Error) {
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
  return typeof value === "string" && value.trim()
    ? value
    : null;
};


// =========================================================
// Salary components
// =========================================================

export const getSalaryComponentsController: RequestHandler =
  async (_req, res) => {
    try {
      const data = await getSalaryComponents();

      res.status(200).json({
        success: true,
        message: "Salary components retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const createSalaryComponentController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = createSalaryComponentSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const data = await createSalaryComponent(parsed.data);

      res.status(201).json({
        success: true,
        message: "Salary component created successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };


// =========================================================
// Salary structures
// =========================================================

export const getSalaryStructuresController: RequestHandler =
  async (_req, res) => {
    try {
      const data = await getSalaryStructures();

      res.status(200).json({
        success: true,
        message: "Salary structures retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const createSalaryStructureController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = createSalaryStructureSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const data = await createSalaryStructure(parsed.data);

      res.status(201).json({
        success: true,
        message: "Salary structure created successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getSalaryStructureComponentsController: RequestHandler =
  async (req, res) => {
    try {
      const id = getParamId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Valid salary structure ID is required",
        });
        return;
      }

      const data = await getSalaryStructureComponents(id);

      res.status(200).json({
        success: true,
        message: "Salary structure components retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const setSalaryStructureComponentsController: RequestHandler =
  async (req, res) => {
    try {
      const id = getParamId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Valid salary structure ID is required",
        });
        return;
      }

      const parsed = assignStructureComponentsSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const data = await setSalaryStructureComponents(
        id,
        parsed.data.components
      );

      res.status(200).json({
        success: true,
        message: "Salary structure components updated successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };


// =========================================================
// Employee salary assignments
// =========================================================

export const assignEmployeeSalaryController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = createSalaryAssignmentSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const data = await assignEmployeeSalary(
        parsed.data,
        req.auth!.user_id
      );

      res.status(201).json({
        success: true,
        message: "Employee salary assigned successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getEmployeeSalaryHistoryController: RequestHandler =
  async (req, res) => {
    try {
      const employeeId = getParamId(req.params.employeeId);

      if (!employeeId) {
        res.status(400).json({
          success: false,
          message: "Valid employee ID is required",
        });
        return;
      }

      const data = await getEmployeeSalaryHistory(employeeId);

      res.status(200).json({
        success: true,
        message: "Employee salary history retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };


// =========================================================
// Payroll settings
// =========================================================

export const getPayrollSettingsController: RequestHandler =
  async (_req, res) => {
    try {
      const data = await getPayrollSettings();

      res.status(200).json({
        success: true,
        message: "Payroll settings retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const configurePayrollSettingsController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = updatePayrollSettingSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const data = await configurePayrollSettings(
        parsed.data,
        req.auth!.user_id
      );

      res.status(200).json({
        success: true,
        message: "Payroll settings updated successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };


// =========================================================
// Payroll runs
// =========================================================

export const generatePayrollController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = createPayrollRunSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const data = await generatePayroll(
        parsed.data,
        req.auth!.user_id
      );

      res.status(201).json({
        success: true,
        message: "Payroll generated successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getPayrollRunsController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = payrollListQuerySchema.safeParse(req.query);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid query parameters",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const data = await getPayrollRuns(
        parsed.data.page,
        parsed.data.limit,
        parsed.data.status
      );

      res.status(200).json({
        success: true,
        message: "Payroll runs retrieved successfully",
        ...data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getPayrollRunByIdController: RequestHandler =
  async (req, res) => {
    try {
      const id = getParamId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Valid payroll run ID is required",
        });
        return;
      }

      const data = await getPayrollRunById(id);

      res.status(200).json({
        success: true,
        message: "Payroll run retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const finalizePayrollRunController: RequestHandler =
  async (req, res) => {
    try {
      const id = getParamId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Valid payroll run ID is required",
        });
        return;
      }

      const data = await finalizePayrollRun(
        id,
        req.auth!.user_id
      );

      res.status(200).json({
        success: true,
        message: "Payroll finalized successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const cancelPayrollRunController: RequestHandler =
  async (req, res) => {
    try {
      const id = getParamId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Valid payroll run ID is required",
        });
        return;
      }

      const data = await cancelPayrollRun(id);

      res.status(200).json({
        success: true,
        message: "Payroll cancelled successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };


// =========================================================
// Employee payslips
// =========================================================

export const getMyPayslipsController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = payrollListQuerySchema.safeParse(req.query);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid query parameters",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const data = await getMyPayslips(
        req.auth!.employee_id,
        parsed.data.page,
        parsed.data.limit
      );

      res.status(200).json({
        success: true,
        message: "Payslips retrieved successfully",
        ...data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const getMyPayslipByIdController: RequestHandler =
  async (req, res) => {
    try {
      const id = getParamId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Valid payslip ID is required",
        });
        return;
      }

      const data = await getMyPayslipById(
        id,
        req.auth!.employee_id
      );

      res.status(200).json({
        success: true,
        message: "Payslip retrieved successfully",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };
