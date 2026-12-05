
import { Router } from "express";

import {
  createJobPositionController,
  deleteJobPositionController,
  getJobPositionByIdController,
  getJobPositionsController,
  updateJobPositionController,
  updateJobPositionStatusController,
} from "../modules/job-positions/controller/job-position.controller.js";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);

// Create job position
router.post(
  "/",
  authorize("job_position.create"),
  createJobPositionController,
);

// List job positions
router.get(
  "/",
  authorize("job_position.read"),
  getJobPositionsController,
);

// Job position details
router.get(
  "/:id",
  authorize("job_position.read"),
  getJobPositionByIdController,
);

// Update job position
router.patch(
  "/:id",
  authorize("job_position.update"),
  updateJobPositionController,
);

// Update job position status
router.patch(
  "/:id/status",
  authorize("job_position.update"),
  updateJobPositionStatusController,
);

// Delete job position
router.delete(
  "/:id",
  authorize("job_position.delete"),
  deleteJobPositionController,
);

export default router;
