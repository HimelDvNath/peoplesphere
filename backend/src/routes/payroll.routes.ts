
import { Router } from "express";
import type { RequestHandler } from "express";

import {
  assignEmployeeSalaryController,
  cancelPayrollRunController,
  configurePayrollSettingsController,
  createSalaryComponentController,
  createSalaryStructureController,
  finalizePayrollRunController,
  generatePayrollController,
  getEmployeeSalaryHistoryController,
  getMyPayslipByIdController,
  getMyPayslipsController,
  getPayrollRunByIdController,
  getPayrollRunsController,
  getPayrollSettingsController,
  getSalaryComponentsController,
  getSalaryStructureComponentsController,
  getSalaryStructuresController,
  setSalaryStructureComponentsController,
} from "../modules/payroll/controller/payroll.controller.js";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);

const requirePayrollAdmin: RequestHandler = (req, res, next) => {
  const roles = req.auth?.roles ?? [];

  if (
    !roles.some(
      (role) => role === "SUPER_ADMIN" || role === "HR_ADMIN"
    )
  ) {
    res.status(403).json({
      success: false,
      message: "Only SUPER_ADMIN or HR_ADMIN can manage payroll",
    });
    return;
  }

  next();
};

const requirePayrollReader: RequestHandler = (req, res, next) => {
  const roles = req.auth?.roles ?? [];

  if (
    !roles.some(
      (role) =>
        role === "SUPER_ADMIN" ||
        role === "HR_ADMIN" ||
        role === "HR"
    )
  ) {
    res.status(403).json({
      success: false,
      message: "Payroll access denied",
    });
    return;
  }

  next();
};


// =========================================================
// Employee self-service payslips
// =========================================================

router.get(
  "/me/payslips",
  authorize("payroll.read"),
  getMyPayslipsController
);

router.get(
  "/me/payslips/:id",
  authorize("payroll.read"),
  getMyPayslipByIdController
);


// =========================================================
// Salary components
// =========================================================

router.get(
  "/components",
  authorize("payroll.manage"),
  requirePayrollAdmin,
  getSalaryComponentsController
);

router.post(
  "/components",
  authorize("payroll.manage"),
  requirePayrollAdmin,
  createSalaryComponentController
);


// =========================================================
// Salary structures
// =========================================================

router.get(
  "/structures",
  authorize("payroll.manage"),
  requirePayrollAdmin,
  getSalaryStructuresController
);

router.post(
  "/structures",
  authorize("payroll.manage"),
  requirePayrollAdmin,
  createSalaryStructureController
);

router.get(
  "/structures/:id/components",
  authorize("payroll.manage"),
  requirePayrollAdmin,
  getSalaryStructureComponentsController
);

router.put(
  "/structures/:id/components",
  authorize("payroll.manage"),
  requirePayrollAdmin,
  setSalaryStructureComponentsController
);


// =========================================================
// Employee salary assignment/history
// =========================================================

router.post(
  "/assignments",
  authorize("payroll.manage"),
  requirePayrollAdmin,
  assignEmployeeSalaryController
);

router.get(
  "/assignments/employee/:employeeId",
  authorize("payroll.manage"),
  requirePayrollAdmin,
  getEmployeeSalaryHistoryController
);


// =========================================================
// Payroll settings
// =========================================================

router.get(
  "/settings",
  authorize("payroll.manage"),
  requirePayrollAdmin,
  getPayrollSettingsController
);

router.put(
  "/settings",
  authorize("payroll.manage"),
  requirePayrollAdmin,
  configurePayrollSettingsController
);


// =========================================================
// Payroll runs
// =========================================================

router.post(
  "/runs",
  authorize("payroll.process"),
  requirePayrollAdmin,
  generatePayrollController
);

router.get(
  "/runs",
  authorize("payroll.read"),
  requirePayrollReader,
  getPayrollRunsController
);

router.get(
  "/runs/:id",
  authorize("payroll.read"),
  requirePayrollReader,
  getPayrollRunByIdController
);

router.patch(
  "/runs/:id/finalize",
  authorize("payroll.approve"),
  requirePayrollAdmin,
  finalizePayrollRunController
);

router.patch(
  "/runs/:id/cancel",
  authorize("payroll.process"),
  requirePayrollAdmin,
  cancelPayrollRunController
);

export default router;
