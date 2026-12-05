import { Router } from "express";

import {
  changePasswordController,
  getCurrentUserController,
  loginController,
  logoutController,
  refreshTokenController,
} from "./controller/auth.controller.js";

import { authenticate } from "../../global/middlewares/authenticate.middleware.js";

const router = Router();

// Public routes
router.post("/login", loginController);
router.post("/refresh", refreshTokenController);
router.post("/logout", logoutController);

// Protected routes
router.get("/me", authenticate, getCurrentUserController);
router.patch(
  "/change-password",
  authenticate,
  changePasswordController,
);

export default router;