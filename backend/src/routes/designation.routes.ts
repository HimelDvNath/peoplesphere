
import { Router } from "express";

import {
  createDesignationController,
  deleteDesignationController,
  getDesignationByIdController,
  getDesignationsController,
  updateDesignationController,
  updateDesignationStatusController,
} from "../modules/designations/controller/designation.controller.js";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);

// Create designation
router.post(
  "/",
  authorize("designation.create"),
  createDesignationController,
);

// List designations
router.get(
  "/",
  authorize("designation.read"),
  getDesignationsController,
);

// Designation details
router.get(
  "/:id",
  authorize("designation.read"),
  getDesignationByIdController,
);

// Update designation
router.patch(
  "/:id",
  authorize("designation.update"),
  updateDesignationController,
);

// Update designation status
router.patch(
  "/:id/status",
  authorize("designation.update"),
  updateDesignationStatusController,
);

// Delete designation
router.delete(
  "/:id",
  authorize("designation.delete"),
  deleteDesignationController,
);

export default router;
