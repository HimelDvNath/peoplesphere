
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
import {
  requireEmployeeCodeAccess,
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
} from "../global/middlewares/employee-access.middleware.js";

const router = Router();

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
  requireEmployeeCodeAccess,
  getEmployeeByCodeController,
);

// Employee details
router.get(
  "/:id",
  authorize("employee.read"),
  requireEmployeeRecordAccess,
  getEmployeeByIdController,
);

// Update personal information
router.patch(
  "/:id",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  updateEmployeeController,
);

// Update employment status
router.patch(
  "/:id/status",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  updateEmployeeStatusController,
);

// Employment history
router.get(
  "/:id/employment-history",
  authorize("employee.read"),
  requireEmployeeRecordAccess,
  getEmployeeEmploymentHistoryController,
);

// Create employment record
router.post(
  "/:id/employments",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  createEmployeeEmploymentController,
);

// Update employment record
router.patch(
  "/:id/employments/:employmentId",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  updateEmployeeEmploymentController,
);

// Employee addresses
router.get(
  "/:id/addresses",
  authorize("employee.read"),
  requireEmployeeRecordAccess,
  getEmployeeAddressesController,
);

router.post(
  "/:id/addresses",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  createEmployeeAddressController,
);

router.patch(
  "/:id/addresses/:addressId",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  updateEmployeeAddressController,
);

router.delete(
  "/:id/addresses/:addressId",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  deleteEmployeeAddressController,
);

// Employee documents
router.get(
  "/:id/documents",
  authorize("employee.read"),
  requireEmployeeRecordAccess,
  getEmployeeDocumentsController,
);

router.post(
  "/:id/documents",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  createEmployeeDocumentController,
);

router.get(
  "/:id/documents/:documentId",
  authorize("employee.read"),
  requireEmployeeRecordAccess,
  getEmployeeDocumentController,
);

router.patch(
  "/:id/documents/:documentId",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  updateEmployeeDocumentController,
);

router.delete(
  "/:id/documents/:documentId",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  deleteEmployeeDocumentController,
);

// Employee education
router.get(
  "/:id/education",
  authorize("employee.read"),
  requireEmployeeRecordAccess,
  getEmployeeEducationsController,
);

router.post(
  "/:id/education",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  createEmployeeEducationController,
);

router.get(
  "/:id/education/:educationId",
  authorize("employee.read"),
  requireEmployeeRecordAccess,
  getEmployeeEducationController,
);

router.patch(
  "/:id/education/:educationId",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  updateEmployeeEducationController,
);

router.delete(
  "/:id/education/:educationId",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  deleteEmployeeEducationController,
);

// Employee experiences
router.get(
  "/:id/experiences",
  authorize("employee.read"),
  requireEmployeeRecordAccess,
  getEmployeeExperiencesController,
);

router.post(
  "/:id/experiences",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  createEmployeeExperienceController,
);

router.get(
  "/:id/experiences/:experienceId",
  authorize("employee.read"),
  requireEmployeeRecordAccess,
  getEmployeeExperienceController,
);

router.patch(
  "/:id/experiences/:experienceId",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  updateEmployeeExperienceController,
);

router.delete(
  "/:id/experiences/:experienceId",
  authorize("employee.update"),
  requireEmployeeRecordAccess,
  requireEmployeeWriteAccess,
  deleteEmployeeExperienceController,
);

export default router;
