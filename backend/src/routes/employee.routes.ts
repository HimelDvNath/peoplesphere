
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

router.get("/:id/documents", getEmployeeDocumentsController);

router.post("/:id/documents", createEmployeeDocumentController);

router.get(
  "/:id/documents/:documentId",
  getEmployeeDocumentController
);

router.patch(
  "/:id/documents/:documentId",
  updateEmployeeDocumentController
);

router.delete(
  "/:id/documents/:documentId",
  deleteEmployeeDocumentController
);
router.get("/:id/education", getEmployeeEducationsController);

router.post("/:id/education", createEmployeeEducationController);

router.get(
  "/:id/education/:educationId",
  getEmployeeEducationController
);

router.patch(
  "/:id/education/:educationId",
  updateEmployeeEducationController
);

router.delete(
  "/:id/education/:educationId",
  deleteEmployeeEducationController
);
router.get("/:id/experiences", getEmployeeExperiencesController);

router.post("/:id/experiences", createEmployeeExperienceController);

router.get(
  "/:id/experiences/:experienceId",
  getEmployeeExperienceController
);

router.patch(
  "/:id/experiences/:experienceId",
  updateEmployeeExperienceController
);

router.delete(
  "/:id/experiences/:experienceId",
  deleteEmployeeExperienceController
);

export default router;
