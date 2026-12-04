
import { Router } from "express";

import {
  getEmployeeByIdController,
  getEmployeeByCodeController,
  getEmployeesController,
} from "../modules/employees/controller/employee.controller.js";

const router = Router();

// GET /employees
router.get("/", getEmployeesController);

// GET /employees/code/:employeeCode
router.get("/code/:employeeCode", getEmployeeByCodeController);

// GET /employees/:id
router.get("/:id", getEmployeeByIdController);

export default router;
