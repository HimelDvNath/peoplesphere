
import { Router } from "express";
import type { RequestHandler } from "express";

import {
  allocateLeaveBalanceController,
  applyForLeaveController,
  approveLeaveApplicationController,
  cancelLeaveApplicationController,
  cancelApprovedLeaveApplicationController,
  createLeaveTypeController,
  getActiveLeaveTypesController,
  getLeaveApplicationByIdController,
  getLeaveApplicationsController,
  getLeaveTypeByIdController,
  getLeaveTypesController,
  getMyLeaveBalancesController,
  getMyLeaveTransactionsController,
  rejectLeaveApplicationController,
  updateLeaveTypeController,
} from "../modules/leave/controller/leave.controller.js";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);

// HR-only role guard.
// SUPER_ADMIN is intentionally excluded from leave approval.
const requireHrRole: RequestHandler = (req, res, next) => {
  const roles = req.auth?.roles ?? [];

  const isHr = roles.some(
    (role) => role === "HR" || role === "HR_ADMIN"
  );

  if (!isHr) {
    res.status(403).json({
      success: false,
      message: "Only HR users can perform this action",
    });
    return;
  }

  next();
};


// =========================================================
// Leave types
// =========================================================

// Employee-accessible active leave types
router.get(
  "/types/active",
  authorize("leave.read"),
  getActiveLeaveTypesController
);

// HR management
router.get(
  "/types",
  authorize("leave.manage_types"),
  requireHrRole,
  getLeaveTypesController
);

router.get(
  "/types/:id",
  authorize("leave.manage_types"),
  requireHrRole,
  getLeaveTypeByIdController
);

router.post(
  "/types",
  authorize("leave.manage_types"),
  requireHrRole,
  createLeaveTypeController
);

router.patch(
  "/types/:id",
  authorize("leave.manage_types"),
  requireHrRole,
  updateLeaveTypeController
);


// =========================================================
// Employee leave balance
// =========================================================

router.get(
  "/me/balances",
  authorize("leave.read"),
  getMyLeaveBalancesController
);

router.get(
  "/me/transactions",
  authorize("leave.read"),
  getMyLeaveTransactionsController
);


// =========================================================
// Leave balance allocation
// =========================================================

router.post(
  "/balances/allocate",
  authorize("leave.allocate"),
  requireHrRole,
  allocateLeaveBalanceController
);


// =========================================================
// Leave applications
// =========================================================

router.post(
  "/applications",
  authorize("leave.apply"),
  applyForLeaveController
);

router.get(
  "/applications",
  authorize("leave.read"),
  getLeaveApplicationsController
);

router.get(
  "/applications/:id",
  authorize("leave.read"),
  getLeaveApplicationByIdController
);

router.patch(
  "/applications/:id/cancel",
  authorize("leave.cancel"),
  cancelLeaveApplicationController
);

router.patch(
  "/applications/:id/cancel-approved",
  authorize("leave.review"),
  requireHrRole,
  cancelApprovedLeaveApplicationController
);


// =========================================================
// HR review
// =========================================================

router.patch(
  "/applications/:id/approve",
  authorize("leave.review"),
  requireHrRole,
  approveLeaveApplicationController
);

router.patch(
  "/applications/:id/reject",
  authorize("leave.review"),
  requireHrRole,
  rejectLeaveApplicationController
);

export default router;
