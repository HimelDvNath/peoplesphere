
import { Router } from "express";

import {
  createDepartmentController,
  deleteDepartmentController,
  getDepartmentByIdController,
  getDepartmentsController,
  updateDepartmentController,
  updateDepartmentStatusController,
} from "../modules/departments/controller/department.controller.js";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);

// Create department
router.post(
  "/",
  authorize("department.create"),
  createDepartmentController,
);

// List departments
router.get(
  "/",
  authorize("department.read"),
  getDepartmentsController,
);

// Department details
router.get(
  "/:id",
  authorize("department.read"),
  getDepartmentByIdController,
);

// Update department
router.patch(
  "/:id",
  authorize("department.update"),
  updateDepartmentController,
);

// Update department status
router.patch(
  "/:id/status",
  authorize("department.update"),
  updateDepartmentStatusController,
);

// Delete department
router.delete(
  "/:id",
  authorize("department.delete"),
  deleteDepartmentController,
);

export default router;
