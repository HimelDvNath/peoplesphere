import { Router } from "express";

import {
  createDepartmentController,
  deleteDepartmentController,
  getDepartmentByIdController,
  getDepartmentsController,
  updateDepartmentController,
  updateDepartmentStatusController,
} from "../modules/departments/controller/department.controller.js";

const router = Router();

// Department CRUD
router.post("/", createDepartmentController);
router.get("/", getDepartmentsController);
router.get("/:id", getDepartmentByIdController);
router.patch("/:id", updateDepartmentController);
router.delete("/:id", deleteDepartmentController);

// Department status
router.patch("/:id/status", updateDepartmentStatusController);

export default router;