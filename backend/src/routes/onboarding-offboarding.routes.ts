
import { Router } from "express";
import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

import {
  createOnboardingController,
  getOnboardingsController,
  getOnboardingByIdController,
  addOnboardingTaskController,
  completeOnboardingTaskController,
  verifyOnboardingTaskController,
  createExitRequestController,
  getExitRequestsController,
  getExitRequestByIdController,
  approveExitRequestController,
  rejectExitRequestController,
  addExitClearanceController,
  completeExitClearanceController,
  finalizeExitRequestController,
} from "../modules/onboarding-offboarding/controller/onboarding-offboarding.controller.js";

const router = Router();

router.use(authenticate);

// Onboarding
router.post(
  "/onboarding",
  authorize("onboarding.create"),
  createOnboardingController,
);

router.get(
  "/onboarding",
  authorize("onboarding.read"),
  getOnboardingsController,
);

router.get(
  "/onboarding/:id",
  authorize("onboarding.read"),
  getOnboardingByIdController,
);

router.post(
  "/onboarding/:id/tasks",
  authorize("onboarding.update"),
  addOnboardingTaskController,
);

router.patch(
  "/onboarding/tasks/:taskId/complete",
  authorize("onboarding.task.complete"),
  completeOnboardingTaskController,
);

router.patch(
  "/onboarding/tasks/:taskId/verify",
  authorize("onboarding.task.verify"),
  verifyOnboardingTaskController,
);

// Offboarding
router.post(
  "/offboarding/requests",
  authorize("offboarding.request"),
  createExitRequestController,
);

router.get(
  "/offboarding/requests",
  authorize("offboarding.read"),
  getExitRequestsController,
);

router.get(
  "/offboarding/requests/:id",
  authorize("offboarding.read"),
  getExitRequestByIdController,
);

router.patch(
  "/offboarding/requests/:id/approve",
  authorize("offboarding.approve"),
  approveExitRequestController,
);

router.patch(
  "/offboarding/requests/:id/reject",
  authorize("offboarding.approve"),
  rejectExitRequestController,
);

router.post(
  "/offboarding/requests/:id/clearances",
  authorize("offboarding.clearance.manage"),
  addExitClearanceController,
);

router.patch(
  "/offboarding/clearances/:clearanceId/complete",
  authorize("offboarding.clearance.manage"),
  completeExitClearanceController,
);

router.patch(
  "/offboarding/requests/:id/finalize",
  authorize("offboarding.finalize"),
  finalizeExitRequestController,
);

export default router;
