
import { Router } from "express";

import {
  createUserController,
  getUserByEmployeeIdController,
  getUserByIdController,
  getUsersController,
  getUserSessionsController,
  resetUserPasswordController,
  revokeUserSessionController,
  updateUsernameController,
  updateUserRolesController,
  updateUserStatusController,
} from "../modules/users/controller/user.controller.js";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);

// Create employee login account
router.post(
  "/",
  authorize("user.create"),
  createUserController,
);

// List users
router.get(
  "/",
  authorize("user.read"),
  getUsersController,
);

// Find user by employee ID
router.get(
  "/employee/:employeeId",
  authorize("user.read"),
  getUserByEmployeeIdController,
);

// User details
router.get(
  "/:id",
  authorize("user.read"),
  getUserByIdController,
);

// Update username
router.patch(
  "/:id",
  authorize("user.update"),
  updateUsernameController,
);

// Activate, disable or lock account
router.patch(
  "/:id/status",
  authorize("user.update"),
  updateUserStatusController,
);

// Admin password reset
router.patch(
  "/:id/reset-password",
  authorize("user.reset_password"),
  resetUserPasswordController,
);

// Assign roles
router.patch(
  "/:id/roles",
  authorize("user.assign_roles"),
  updateUserRolesController,
);

// View user's sessions
router.get(
  "/:id/sessions",
  authorize("user.read"),
  getUserSessionsController,
);

// Revoke a specific session
router.delete(
  "/:id/sessions/:sessionId",
  authorize("user.update"),
  revokeUserSessionController,
);

export default router;
