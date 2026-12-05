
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
  getEmployeeDocumentsController,
  getEmployeeDocumentController,
  createEmployeeDocumentController,
  updateEmployeeDocumentController,
  deleteEmployeeDocumentController,
  getEmployeeEducationsController,
  getEmployeeEducationController,
  createEmployeeEducationController,
  updateEmployeeEducationController,
  deleteEmployeeEducationController,
  getEmployeeExperiencesController,
  getEmployeeExperienceController,
  createEmployeeExperienceController,
  updateEmployeeExperienceController,
  deleteEmployeeExperienceController,
} from "../modules/employees/controller/employee.controller.js";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

const router = Router();

// All employee routes require authentication.
router.use(authenticate);

// Employee list
router.get(
  "/",
  authorize("employee.read"),
  getEmployeesController,
);

// Find employee by code
router.get(
  "/code/:employeeCode",
  authorize("employee.read"),
  getEmployeeByCodeController,
);

// Employee details
router.get(
  "/:id",
  authorize("employee.read"),
  getEmployeeByIdController,
);

// Update personal information
router.patch(
  "/:id",
  authorize("employee.update"),
  updateEmployeeController,
);

// Update employment status
router.patch(
  "/:id/status",
  authorize("employee.update"),
  updateEmployeeStatusController,
);

// Employment history
router.get(
  "/:id/employment-history",
  authorize("employee.read"),
  getEmployeeEmploymentHistoryController,
);

// Create employment record
router.post(
  "/:id/employments",
  authorize("employee.update"),
  createEmployeeEmploymentController,
);

// Update employment record
router.patch(
  "/:id/employments/:employmentId",
  authorize("employee.update"),
  updateEmployeeEmploymentController,
);

// Employee addresses
router.get(
  "/:id/addresses",
  authorize("employee.read"),
  getEmployeeAddressesController,
);

router.post(
  "/:id/addresses",
  authorize("employee.update"),
  createEmployeeAddressController,
);

router.patch(
  "/:id/addresses/:addressId",
  authorize("employee.update"),
  updateEmployeeAddressController,
);

router.delete(
  "/:id/addresses/:addressId",
  authorize("employee.update"),
  deleteEmployeeAddressController,
);

// Employee documents
router.get(
  "/:id/documents",
  authorize("employee.read"),
  getEmployeeDocumentsController,
);

router.post(
  "/:id/documents",
  authorize("employee.update"),
  createEmployeeDocumentController,
);

router.get(
  "/:id/documents/:documentId",
  authorize("employee.read"),
  getEmployeeDocumentController,
);

router.patch(
  "/:id/documents/:documentId",
  authorize("employee.update"),
  updateEmployeeDocumentController,
);

router.delete(
  "/:id/documents/:documentId",
  authorize("employee.update"),
  deleteEmployeeDocumentController,
);

// Employee education
router.get(
  "/:id/education",
  authorize("employee.read"),
  getEmployeeEducationsController,
);

router.post(
  "/:id/education",
  authorize("employee.update"),
  createEmployeeEducationController,
);

router.get(
  "/:id/education/:educationId",
  authorize("employee.read"),
  getEmployeeEducationController,
);

router.patch(
  "/:id/education/:educationId",
  authorize("employee.update"),
  updateEmployeeEducationController,
);

router.delete(
  "/:id/education/:educationId",
  authorize("employee.update"),
  deleteEmployeeEducationController,
);

// Employee experiences
router.get(
  "/:id/experiences",
  authorize("employee.read"),
  getEmployeeExperiencesController,
);

router.post(
  "/:id/experiences",
  authorize("employee.update"),
  createEmployeeExperienceController,
);

router.get(
  "/:id/experiences/:experienceId",
  authorize("employee.read"),
  getEmployeeExperienceController,
);

router.patch(
  "/:id/experiences/:experienceId",
  authorize("employee.update"),
  updateEmployeeExperienceController,
);

router.delete(
  "/:id/experiences/:experienceId",
  authorize("employee.update"),
  deleteEmployeeExperienceController,
);

export default router;
