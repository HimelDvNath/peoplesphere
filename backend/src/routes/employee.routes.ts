
import { Router } from "express";

import {
  getEmployeeByIdController,
  getEmployeeByCodeController,
  getEmployeesController,
  updateEmployeeController,
  getEmployeeEmploymentHistoryController,
  createEmployeeEmploymentController,
  updateEmployeeEmploymentController,
  updateEmployeeStatusController,
   getEmployeeAddressesController,
  createEmployeeAddressController,
  updateEmployeeAddressController,
  deleteEmployeeAddressController,
} from "../modules/employees/controller/employee.controller.js";

const router = Router();

// GET /employees
router.get("/", getEmployeesController);

// GET /employees/code/:employeeCode
router.get("/code/:employeeCode", getEmployeeByCodeController);

// GET /employees/:id
router.get("/:id", getEmployeeByIdController);

// Employee personal information
router.patch("/:id", updateEmployeeController);

// Employee status
router.patch("/:id/status", updateEmployeeStatusController);

// Employment history
router.get(
  "/:id/employment-history",
  getEmployeeEmploymentHistoryController
);

// Create new employment record
router.post(
  "/:id/employments",
  createEmployeeEmploymentController
);

// Update employment record
router.patch(
  "/:id/employments/:employmentId",
  updateEmployeeEmploymentController
);

// Employee addresses
router.get("/:id/addresses", getEmployeeAddressesController);

router.post("/:id/addresses", createEmployeeAddressController);

router.patch(
  "/:id/addresses/:addressId",
  updateEmployeeAddressController
);

router.delete(
  "/:id/addresses/:addressId",
  deleteEmployeeAddressController
);

export default router;
