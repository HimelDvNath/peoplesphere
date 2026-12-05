
import type { RequestHandler } from "express";
import { getEmployeeAccessContext } from "../../../global/authorization/employee-access.js";

import {
  getEmployeeById,
  getEmployeeByCode,
  getEmployees,
  updateEmployeeById,
  getEmployeeEmploymentHistory,
  addEmployeeEmployment,
  updateEmployeeEmployment,
  changeEmployeeEmploymentStatus,
  getEmployeeAddresses,
  addEmployeeAddress,
  editEmployeeAddress,
  removeEmployeeAddress,
  getEmployeeDocuments,
  getEmployeeDocument,
  addEmployeeDocument,
  editEmployeeDocument,
  removeEmployeeDocument,
  getEmployeeEducations,
  getEmployeeEducation,
  addEmployeeEducation,
  editEmployeeEducation,
  removeEmployeeEducation,
  getEmployeeExperiences,
  getEmployeeExperience,
  addEmployeeExperience,
  editEmployeeExperience,
  removeEmployeeExperience,
} from "../service/employee.service.js";

import {
  updateEmployeeSchema,
  createEmploymentSchema,
  updateEmploymentSchema,
  updateEmploymentStatusSchema,
  createEmployeeAddressSchema,
  updateEmployeeAddressSchema,
  createEmployeeDocumentSchema,
  updateEmployeeDocumentSchema,
  createEmployeeEducationSchema,
  updateEmployeeEducationSchema,
  createEmployeeExperienceSchema,
  updateEmployeeExperienceSchema,
} from "../../../global/validation/employee.validation.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const EMPLOYMENT_STATUSES = [
  "PROBATION",
  "ACTIVE",
  "RESIGNED",
  "TERMINATED",
] as const;

// Get employee by UUID
export const getEmployeeByIdController: RequestHandler = async (
  req,
  res
) => {
  const id = req.params.id;

  if (typeof id !== "string" || !UUID_REGEX.test(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid employee ID",
    });
    return;
  }

  const employee = await getEmployeeById(id, getEmployeeAccessContext(req.auth!));

  res.status(200).json({
    success: true,
    message: "Employee retrieved successfully",
    data: employee,
  });
};

// Get employee by employee code
export const getEmployeeByCodeController: RequestHandler = async (
  req,
  res
) => {
  const employeeCode = req.params.employeeCode;

  if (
    typeof employeeCode !== "string" ||
    employeeCode.trim().length === 0
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid employee code",
    });
    return;
  }

  const employee = await getEmployeeByCode(employeeCode, getEmployeeAccessContext(req.auth!));

  res.status(200).json({
    success: true,
    message: "Employee retrieved successfully",
    data: employee,
  });
};

// Get employee list
export const getEmployeesController: RequestHandler = async (
  req,
  res
) => {
  const pageParam = req.query.page ?? "1";
  const limitParam = req.query.limit ?? "10";
  const searchParam = req.query.search;
  const departmentParam = req.query.departmentId;
  const designationParam = req.query.designationId;
  const statusParam = req.query.employmentStatus;

  // Validate query parameter types
  if (
    typeof pageParam !== "string" ||
    typeof limitParam !== "string" ||
    (searchParam !== undefined &&
      typeof searchParam !== "string") ||
    (departmentParam !== undefined &&
      typeof departmentParam !== "string") ||
    (designationParam !== undefined &&
      typeof designationParam !== "string") ||
    (statusParam !== undefined &&
      typeof statusParam !== "string")
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid query parameters",
    });
    return;
  }

  // Validate pagination values
  if (
    !/^[1-9]\d*$/.test(pageParam) ||
    !/^[1-9]\d*$/.test(limitParam)
  ) {
    res.status(400).json({
      success: false,
      message: "Page and limit must be positive integers",
    });
    return;
  }

  const page = Number(pageParam);
  const limit = Number(limitParam);

  if (
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    limit > 100 ||
    !Number.isSafeInteger((page - 1) * limit)
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid pagination parameters",
    });
    return;
  }

  // Validate search
  const search = searchParam?.trim();

  if (search !== undefined && search.length > 100) {
    res.status(400).json({
      success: false,
      message: "Search cannot exceed 100 characters",
    });
    return;
  }

  // Validate department UUID
  if (
    departmentParam !== undefined &&
    !UUID_REGEX.test(departmentParam)
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid department ID",
    });
    return;
  }

  // Validate designation UUID
  if (
    designationParam !== undefined &&
    !UUID_REGEX.test(designationParam)
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid designation ID",
    });
    return;
  }

  // Validate employment status
  if (
    statusParam !== undefined &&
    !EMPLOYMENT_STATUSES.includes(
      statusParam as (typeof EMPLOYMENT_STATUSES)[number]
    )
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid employment status",
    });
    return;
  }

  const filters = {
    ...(search ? { search } : {}),
    ...(departmentParam ? { departmentId: departmentParam } : {}),
    ...(designationParam
      ? { designationId: designationParam }
      : {}),
    ...(statusParam ? { employmentStatus: statusParam } : {}),
  };

  const result = await getEmployees(page, limit, getEmployeeAccessContext(req.auth!), filters);

  res.status(200).json({
    success: true,
    message: "Employees retrieved successfully",
    data: result,
  });
};
// PATCH /employees/:id
export const updateEmployeeController: RequestHandler = async (
  req,
  res
) => {
  const id = req.params.id;

  if (typeof id !== "string" || !UUID_REGEX.test(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid employee ID",
    });
    return;
  }

  const validation = updateEmployeeSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: validation.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  const employee = await updateEmployeeById(id, validation.data, getEmployeeAccessContext(req.auth!));

  res.status(200).json({
    success: true,
    message: "Employee updated successfully",
    data: employee,
  });
};

// GET /employees/:id/employment-history
export const getEmployeeEmploymentHistoryController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;

    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid employee ID",
      });
      return;
    }

    const history = await getEmployeeEmploymentHistory(id, getEmployeeAccessContext(req.auth!));

    res.status(200).json({
      success: true,
      message: "Employment history retrieved successfully",
      data: history,
    });
  };

// POST /employees/:id/employments
export const createEmployeeEmploymentController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;

    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid employee ID",
      });
      return;
    }

    const validation = createEmploymentSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    const employment = await addEmployeeEmployment(
      id,
      validation.data,
      getEmployeeAccessContext(req.auth!)
    );

    res.status(201).json({
      success: true,
      message: "Employment record created successfully",
      data: employment,
    });
  };

// PATCH /employees/:id/employments/:employmentId
export const updateEmployeeEmploymentController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;
    const employmentId = req.params.employmentId;

    if (
      typeof id !== "string" ||
      !UUID_REGEX.test(id) ||
      typeof employmentId !== "string" ||
      !UUID_REGEX.test(employmentId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employee or employment ID",
      });
      return;
    }

    const validation = updateEmploymentSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    const employment = await updateEmployeeEmployment(
      id,
      employmentId,
      validation.data,
      getEmployeeAccessContext(req.auth!)
    );

    res.status(200).json({
      success: true,
      message: "Employment record updated successfully",
      data: employment,
    });
  };

// PATCH /employees/:id/status
export const updateEmployeeStatusController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;

    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid employee ID",
      });
      return;
    }

    const validation = updateEmploymentStatusSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    const employment = await changeEmployeeEmploymentStatus(
      id,
      validation.data,
      getEmployeeAccessContext(req.auth!)
    );

    res.status(200).json({
      success: true,
      message: "Employee status updated successfully",
      data: employment,
    });
  };

  // GET /employees/:id/addresses
export const getEmployeeAddressesController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;

    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid employee ID",
      });
      return;
    }

    const addresses = await getEmployeeAddresses(id, getEmployeeAccessContext(req.auth!));

    res.status(200).json({
      success: true,
      message: "Employee addresses retrieved successfully",
      data: addresses,
    });
  };

// POST /employees/:id/addresses
export const createEmployeeAddressController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;

    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid employee ID",
      });
      return;
    }

    const validation = createEmployeeAddressSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    const address = await addEmployeeAddress(
      id,
      validation.data,
      getEmployeeAccessContext(req.auth!)
    );

    res.status(201).json({
      success: true,
      message: "Employee address created successfully",
      data: address,
    });
  };

// PATCH /employees/:id/addresses/:addressId
export const updateEmployeeAddressController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;
    const addressId = req.params.addressId;

    if (
      typeof id !== "string" ||
      !UUID_REGEX.test(id) ||
      typeof addressId !== "string" ||
      !UUID_REGEX.test(addressId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employee or address ID",
      });
      return;
    }

    const validation = updateEmployeeAddressSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    const address = await editEmployeeAddress(
      id,
      addressId,
      validation.data,
      getEmployeeAccessContext(req.auth!)
    );

    res.status(200).json({
      success: true,
      message: "Employee address updated successfully",
      data: address,
    });
  };

// DELETE /employees/:id/addresses/:addressId
export const deleteEmployeeAddressController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;
    const addressId = req.params.addressId;

    if (
      typeof id !== "string" ||
      !UUID_REGEX.test(id) ||
      typeof addressId !== "string" ||
      !UUID_REGEX.test(addressId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employee or address ID",
      });
      return;
    }

    await removeEmployeeAddress(id, addressId, getEmployeeAccessContext(req.auth!));

    res.status(200).json({
      success: true,
      message: "Employee address deleted successfully",
    });
  };
  export const getEmployeeDocumentsController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;

    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      res.status(400).json({ success: false, message: "Invalid employee ID" });
      return;
    }

    const documents = await getEmployeeDocuments(id, getEmployeeAccessContext(req.auth!));

    res.status(200).json({
      success: true,
      message: "Employee documents retrieved successfully",
      data: documents,
    });
  };

export const getEmployeeDocumentController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;
    const documentId = req.params.documentId;

    if (
      typeof id !== "string" || !UUID_REGEX.test(id) ||
      typeof documentId !== "string" || !UUID_REGEX.test(documentId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employee or document ID",
      });
      return;
    }

    const document = await getEmployeeDocument(id, documentId, getEmployeeAccessContext(req.auth!));

    res.status(200).json({
      success: true,
      message: "Employee document retrieved successfully",
      data: document,
    });
  };

export const createEmployeeDocumentController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;

    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      res.status(400).json({ success: false, message: "Invalid employee ID" });
      return;
    }

    const validation = createEmployeeDocumentSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
      return;
    }

    const document = await addEmployeeDocument(id, validation.data, getEmployeeAccessContext(req.auth!));

    res.status(201).json({
      success: true,
      message: "Employee document created successfully",
      data: document,
    });
  };

export const updateEmployeeDocumentController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;
    const documentId = req.params.documentId;

    if (
      typeof id !== "string" || !UUID_REGEX.test(id) ||
      typeof documentId !== "string" || !UUID_REGEX.test(documentId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employee or document ID",
      });
      return;
    }

    const validation = updateEmployeeDocumentSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
      return;
    }

    const document = await editEmployeeDocument(
      id,
      documentId,
      validation.data,
      getEmployeeAccessContext(req.auth!)
    );

    res.status(200).json({
      success: true,
      message: "Employee document updated successfully",
      data: document,
    });
  };

export const deleteEmployeeDocumentController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;
    const documentId = req.params.documentId;

    if (
      typeof id !== "string" || !UUID_REGEX.test(id) ||
      typeof documentId !== "string" || !UUID_REGEX.test(documentId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employee or document ID",
      });
      return;
    }

    await removeEmployeeDocument(id, documentId, getEmployeeAccessContext(req.auth!));

    res.status(200).json({
      success: true,
      message: "Employee document deleted successfully",
    });
  };
  export const getEmployeeEducationsController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;

    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      res.status(400).json({ success: false, message: "Invalid employee ID" });
      return;
    }

    const education = await getEmployeeEducations(id, getEmployeeAccessContext(req.auth!));

    res.status(200).json({
      success: true,
      message: "Employee education records retrieved successfully",
      data: education,
    });
  };

export const getEmployeeEducationController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;
    const educationId = req.params.educationId;

    if (
      typeof id !== "string" || !UUID_REGEX.test(id) ||
      typeof educationId !== "string" || !UUID_REGEX.test(educationId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employee or education ID",
      });
      return;
    }

    const education = await getEmployeeEducation(id, educationId, getEmployeeAccessContext(req.auth!));

    res.status(200).json({
      success: true,
      message: "Employee education retrieved successfully",
      data: education,
    });
  };

export const createEmployeeEducationController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;

    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      res.status(400).json({ success: false, message: "Invalid employee ID" });
      return;
    }

    const validation = createEmployeeEducationSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
      return;
    }

    const education = await addEmployeeEducation(id, validation.data, getEmployeeAccessContext(req.auth!));

    res.status(201).json({
      success: true,
      message: "Employee education created successfully",
      data: education,
    });
  };

export const updateEmployeeEducationController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;
    const educationId = req.params.educationId;

    if (
      typeof id !== "string" || !UUID_REGEX.test(id) ||
      typeof educationId !== "string" || !UUID_REGEX.test(educationId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employee or education ID",
      });
      return;
    }

    const validation = updateEmployeeEducationSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
      return;
    }

    const education = await editEmployeeEducation(
      id,
      educationId,
      validation.data,
      getEmployeeAccessContext(req.auth!)
    );

    res.status(200).json({
      success: true,
      message: "Employee education updated successfully",
      data: education,
    });
  };

export const deleteEmployeeEducationController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;
    const educationId = req.params.educationId;

    if (
      typeof id !== "string" || !UUID_REGEX.test(id) ||
      typeof educationId !== "string" || !UUID_REGEX.test(educationId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employee or education ID",
      });
      return;
    }

    await removeEmployeeEducation(id, educationId, getEmployeeAccessContext(req.auth!));

    res.status(200).json({
      success: true,
      message: "Employee education deleted successfully",
    });
  };
  export const getEmployeeExperiencesController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;

    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      res.status(400).json({ success: false, message: "Invalid employee ID" });
      return;
    }

    const experiences = await getEmployeeExperiences(id, getEmployeeAccessContext(req.auth!));

    res.status(200).json({
      success: true,
      message: "Employee experiences retrieved successfully",
      data: experiences,
    });
  };

export const getEmployeeExperienceController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;
    const experienceId = req.params.experienceId;

    if (
      typeof id !== "string" || !UUID_REGEX.test(id) ||
      typeof experienceId !== "string" || !UUID_REGEX.test(experienceId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employee or experience ID",
      });
      return;
    }

    const experience = await getEmployeeExperience(id, experienceId, getEmployeeAccessContext(req.auth!));

    res.status(200).json({
      success: true,
      message: "Employee experience retrieved successfully",
      data: experience,
    });
  };

export const createEmployeeExperienceController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;

    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      res.status(400).json({ success: false, message: "Invalid employee ID" });
      return;
    }

    const validation = createEmployeeExperienceSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
      return;
    }

    const experience = await addEmployeeExperience(id, validation.data, getEmployeeAccessContext(req.auth!));

    res.status(201).json({
      success: true,
      message: "Employee experience created successfully",
      data: experience,
    });
  };

export const updateEmployeeExperienceController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;
    const experienceId = req.params.experienceId;

    if (
      typeof id !== "string" || !UUID_REGEX.test(id) ||
      typeof experienceId !== "string" || !UUID_REGEX.test(experienceId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employee or experience ID",
      });
      return;
    }

    const validation = updateEmployeeExperienceSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
      return;
    }

    const experience = await editEmployeeExperience(
      id,
      experienceId,
      validation.data,
      getEmployeeAccessContext(req.auth!)
    );

    res.status(200).json({
      success: true,
      message: "Employee experience updated successfully",
      data: experience,
    });
  };

export const deleteEmployeeExperienceController: RequestHandler =
  async (req, res) => {
    const id = req.params.id;
    const experienceId = req.params.experienceId;

    if (
      typeof id !== "string" || !UUID_REGEX.test(id) ||
      typeof experienceId !== "string" || !UUID_REGEX.test(experienceId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employee or experience ID",
      });
      return;
    }

    await removeEmployeeExperience(id, experienceId, getEmployeeAccessContext(req.auth!));

    res.status(200).json({
      success: true,
      message: "Employee experience deleted successfully",
    });
  };