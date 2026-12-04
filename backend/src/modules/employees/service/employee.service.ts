
import {
  findEmployeeById,
  findEmployeeByCode,
  findEmployees,
  updateEmployee as updateEmployeeRepository,
  findEmploymentHistory,
  createEmployment as createEmploymentRepository,
  updateEmployment as updateEmploymentRepository,
  updateEmployeeEmploymentStatus,
  findEmployeeAddresses,
  findEmployeeAddressById,
  createEmployeeAddress as createAddressRepository,
  updateEmployeeAddress as updateAddressRepository,
  deleteEmployeeAddress as deleteAddressRepository,
  findEmployeeDocuments,
  findEmployeeDocumentById,
  createEmployeeDocument as createDocumentRepository,
  updateEmployeeDocument as updateDocumentRepository,
  deleteEmployeeDocument as deleteDocumentRepository,
  findEmployeeEducations,
  findEmployeeEducationById,
  createEmployeeEducation as createEducationRepository,
  updateEmployeeEducation as updateEducationRepository,
  deleteEmployeeEducation as deleteEducationRepository,
  findEmployeeExperiences,
  findEmployeeExperienceById,
  createEmployeeExperience as createExperienceRepository,
  updateEmployeeExperience as updateExperienceRepository,
  deleteEmployeeExperience as deleteExperienceRepository,
  type EmployeeFilters,
} from "../repository/employee.repository.js";

import type {
  UpdateEmployeeInput,
  CreateEmploymentInput,
  UpdateEmploymentInput,
  UpdateEmploymentStatusInput,
  CreateEmployeeAddressInput,
  UpdateEmployeeAddressInput,
  CreateEmployeeDocumentInput,
  UpdateEmployeeDocumentInput,
  CreateEmployeeEducationInput,
  UpdateEmployeeEducationInput,
  CreateEmployeeExperienceInput,
  UpdateEmployeeExperienceInput,
} from "../../../global/validation/employee.validation.js";

export class EmployeeNotFoundError extends Error {
  public readonly statusCode = 404;

  constructor(identifier: string) {
    super(`Employee not found: ${identifier}`);
    this.name = "EmployeeNotFoundError";
  }
}

// Get employee by UUID
export const getEmployeeById = async (id: string) => {
  const employee = await findEmployeeById(id);

  if (!employee) {
    throw new EmployeeNotFoundError(id);
  }

  return employee;
};

// Get employee by employee code
export const getEmployeeByCode = async (
  employeeCode: string
) => {
  const employee = await findEmployeeByCode(employeeCode);

  if (!employee) {
    throw new EmployeeNotFoundError(employeeCode);
  }

  return employee;
};

// Get employee list with pagination and filters
export const getEmployees = async (
  page: number,
  limit: number,
  filters: EmployeeFilters = {}
) => {
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new Error("Page must be a positive integer");
  }

  if (
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw new Error("Limit must be between 1 and 100");
  }

  const offset = (page - 1) * limit;

  if (!Number.isSafeInteger(offset)) {
    throw new Error("Invalid pagination offset");
  }

  const result = await findEmployees(
    limit,
    offset,
    filters
  );

  const totalPages = Math.ceil(result.total / limit);

  return {
    employees: result.employees,
    pagination: {
      total: result.total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
};
// Update employee personal information
export const updateEmployeeById = async (
  id: string,
  data: UpdateEmployeeInput
) => {
  const employee = await updateEmployeeRepository(id, data);

  if (!employee) {
    throw new EmployeeNotFoundError(id);
  }

  return employee;
};

// Get employee employment history
export const getEmployeeEmploymentHistory = async (
  employeeId: string
) => {
  await getEmployeeById(employeeId);

  return findEmploymentHistory(employeeId);
};

// Create employment record
export const addEmployeeEmployment = async (
  employeeId: string,
  data: CreateEmploymentInput
) => {
  await getEmployeeById(employeeId);

  return createEmploymentRepository(employeeId, data);
};

// Update employment record
export const updateEmployeeEmployment = async (
  employeeId: string,
  employmentId: string,
  data: UpdateEmploymentInput
) => {
  await getEmployeeById(employeeId);

  const employment = await updateEmploymentRepository(
    employeeId,
    employmentId,
    data
  );

  if (!employment) {
    throw new Error("Employment record not found");
  }

  return employment;
};

// Update current employment status
export const changeEmployeeEmploymentStatus = async (
  employeeId: string,
  data: UpdateEmploymentStatusInput
) => {
  await getEmployeeById(employeeId);

  const employment = await updateEmployeeEmploymentStatus(
    employeeId,
    data
  );

  if (!employment) {
    throw new Error("No current employment record found");
  }

  return employment;
};

export class EmployeeAddressNotFoundError extends Error {
  public readonly statusCode = 404;

  constructor() {
    super("Employee address not found");
    this.name = "EmployeeAddressNotFoundError";
  }
}

// List addresses
export const getEmployeeAddresses = async (
  employeeId: string
) => {
  await getEmployeeById(employeeId);

  return findEmployeeAddresses(employeeId);
};

// Create address
export const addEmployeeAddress = async (
  employeeId: string,
  data: CreateEmployeeAddressInput
) => {
  await getEmployeeById(employeeId);

  return createAddressRepository(employeeId, data);
};

// Update address
export const editEmployeeAddress = async (
  employeeId: string,
  addressId: string,
  data: UpdateEmployeeAddressInput
) => {
  const address = await updateAddressRepository(
    employeeId,
    addressId,
    data
  );

  if (!address) {
    throw new EmployeeAddressNotFoundError();
  }

  return address;
};

// Delete address
export const removeEmployeeAddress = async (
  employeeId: string,
  addressId: string
) => {
  const deleted = await deleteAddressRepository(
    employeeId,
    addressId
  );

  if (!deleted) {
    throw new EmployeeAddressNotFoundError();
  }
};


export class EmployeeDocumentNotFoundError extends Error {
  public readonly statusCode = 404;

  constructor() {
    super("Employee document not found");
    this.name = "EmployeeDocumentNotFoundError";
  }
}

export const getEmployeeDocuments = async (employeeId: string) => {
  await getEmployeeById(employeeId);
  return findEmployeeDocuments(employeeId);
};

export const getEmployeeDocument = async (
  employeeId: string,
  documentId: string
) => {
  await getEmployeeById(employeeId);

  const document = await findEmployeeDocumentById(
    employeeId,
    documentId
  );

  if (!document) throw new EmployeeDocumentNotFoundError();

  return document;
};

export const addEmployeeDocument = async (
  employeeId: string,
  data: CreateEmployeeDocumentInput
) => {
  await getEmployeeById(employeeId);
  return createDocumentRepository(employeeId, data);
};

export const editEmployeeDocument = async (
  employeeId: string,
  documentId: string,
  data: UpdateEmployeeDocumentInput
) => {
  const document = await updateDocumentRepository(
    employeeId,
    documentId,
    data
  );

  if (!document) throw new EmployeeDocumentNotFoundError();

  return document;
};

export const removeEmployeeDocument = async (
  employeeId: string,
  documentId: string
) => {
  const deleted = await deleteDocumentRepository(
    employeeId,
    documentId
  );

  if (!deleted) throw new EmployeeDocumentNotFoundError();
};
export class EmployeeEducationNotFoundError extends Error {
  public readonly statusCode = 404;

  constructor() {
    super("Employee education record not found");
    this.name = "EmployeeEducationNotFoundError";
  }
}

export const getEmployeeEducations = async (employeeId: string) => {
  await getEmployeeById(employeeId);
  return findEmployeeEducations(employeeId);
};

export const getEmployeeEducation = async (
  employeeId: string,
  educationId: string
) => {
  await getEmployeeById(employeeId);

  const education = await findEmployeeEducationById(
    employeeId,
    educationId
  );

  if (!education) throw new EmployeeEducationNotFoundError();

  return education;
};

export const addEmployeeEducation = async (
  employeeId: string,
  data: CreateEmployeeEducationInput
) => {
  await getEmployeeById(employeeId);
  return createEducationRepository(employeeId, data);
};

export const editEmployeeEducation = async (
  employeeId: string,
  educationId: string,
  data: UpdateEmployeeEducationInput
) => {
  const education = await updateEducationRepository(
    employeeId,
    educationId,
    data
  );

  if (!education) throw new EmployeeEducationNotFoundError();

  return education;
};

export const removeEmployeeEducation = async (
  employeeId: string,
  educationId: string
) => {
  const deleted = await deleteEducationRepository(
    employeeId,
    educationId
  );

  if (!deleted) throw new EmployeeEducationNotFoundError();
};
export class EmployeeExperienceNotFoundError extends Error {
  public readonly statusCode = 404;

  constructor() {
    super("Employee experience record not found");
    this.name = "EmployeeExperienceNotFoundError";
  }
}

export const getEmployeeExperiences = async (employeeId: string) => {
  await getEmployeeById(employeeId);
  return findEmployeeExperiences(employeeId);
};

export const getEmployeeExperience = async (
  employeeId: string,
  experienceId: string
) => {
  await getEmployeeById(employeeId);

  const experience = await findEmployeeExperienceById(
    employeeId,
    experienceId
  );

  if (!experience) throw new EmployeeExperienceNotFoundError();

  return experience;
};

export const addEmployeeExperience = async (
  employeeId: string,
  data: CreateEmployeeExperienceInput
) => {
  await getEmployeeById(employeeId);
  return createExperienceRepository(employeeId, data);
};

export const editEmployeeExperience = async (
  employeeId: string,
  experienceId: string,
  data: UpdateEmployeeExperienceInput
) => {
  const experience = await updateExperienceRepository(
    employeeId,
    experienceId,
    data
  );

  if (!experience) throw new EmployeeExperienceNotFoundError();

  return experience;
};

export const removeEmployeeExperience = async (
  employeeId: string,
  experienceId: string
) => {
  const deleted = await deleteExperienceRepository(
  employeeId,
  experienceId
);

  if (!deleted) throw new EmployeeExperienceNotFoundError();
};