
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
  canAccessEmployee,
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
import type { EmployeeAccessContext } from "../../../global/authorization/employee-access.js";

export class EmployeeNotFoundError extends Error {
  public readonly statusCode = 404;

  constructor(identifier: string) {
    super(`Employee not found: ${identifier}`);
    this.name = "EmployeeNotFoundError";
  }
}
export class EmployeeAccessDeniedError extends Error {
  public readonly statusCode = 403;

  constructor() {
    super("You cannot access this employee record");
    this.name = "EmployeeAccessDeniedError";
  }
}

const assertEmployeeAccess = async (
  employeeId: string,
  access: EmployeeAccessContext,
): Promise<void> => {
  const allowed = await canAccessEmployee(
    employeeId,
    access.employeeId,
    access.scope,
  );

  if (!allowed) {
    throw new EmployeeAccessDeniedError();
  }
};

// Get employee by UUID
export const getEmployeeById = async (
  id: string,
  access: EmployeeAccessContext,
) => {
  await assertEmployeeAccess(id, access);

  const employee = await findEmployeeById(id);

  if (!employee) {
    throw new EmployeeNotFoundError(id);
  }

  return employee;
};

// Get employee by employee code
export const getEmployeeByCode = async (
  employeeCode: string,
  access: EmployeeAccessContext,
) => {
  const employee = await findEmployeeByCode(employeeCode);

  if (!employee) {
    throw new EmployeeNotFoundError(employeeCode);
  }

  await assertEmployeeAccess(employee.id, access);

  return employee;
};

// Get employee list with pagination and filters
export const getEmployees = async (
  page: number,
  limit: number,
  access: EmployeeAccessContext,
  filters: EmployeeFilters = {},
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

  const result = await findEmployees(limit, offset, {
    ...filters,
    accessScope: access.scope,
    currentEmployeeId: access.employeeId,
  });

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
  data: UpdateEmployeeInput,
  access: EmployeeAccessContext
) => {
  await assertEmployeeAccess(id, access);

  const employee = await updateEmployeeRepository(id, data);

  if (!employee) {
    throw new EmployeeNotFoundError(id);
  }

  return employee;
};

// Get employee employment history
export const getEmployeeEmploymentHistory = async (
  employeeId: string,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

  return findEmploymentHistory(employeeId);
};

// Create employment record
export const addEmployeeEmployment = async (
  employeeId: string,
  data: CreateEmploymentInput,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

  return createEmploymentRepository(employeeId, data);
};

// Update employment record
export const updateEmployeeEmployment = async (
  employeeId: string,
  employmentId: string,
  data: UpdateEmploymentInput,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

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
  data: UpdateEmploymentStatusInput,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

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
  employeeId: string,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

  return findEmployeeAddresses(employeeId);
};

// Create address
export const addEmployeeAddress = async (
  employeeId: string,
  data: CreateEmployeeAddressInput,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

  return createAddressRepository(employeeId, data);
};

// Update address
export const editEmployeeAddress = async (
  employeeId: string,
  addressId: string,
  data: UpdateEmployeeAddressInput,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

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
  addressId: string,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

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

export const getEmployeeDocuments = async (employeeId: string, access: EmployeeAccessContext) => {
  await getEmployeeById(employeeId, access);
  return findEmployeeDocuments(employeeId);
};

export const getEmployeeDocument = async (
  employeeId: string,
  documentId: string,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

  const document = await findEmployeeDocumentById(
    employeeId,
    documentId
  );

  if (!document) throw new EmployeeDocumentNotFoundError();

  return document;
};

export const addEmployeeDocument = async (
  employeeId: string,
  data: CreateEmployeeDocumentInput,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);
  return createDocumentRepository(employeeId, data);
};

export const editEmployeeDocument = async (
  employeeId: string,
  documentId: string,
  data: UpdateEmployeeDocumentInput,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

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
  documentId: string,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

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

export const getEmployeeEducations = async (employeeId: string, access: EmployeeAccessContext) => {
  await getEmployeeById(employeeId, access);
  return findEmployeeEducations(employeeId);
};

export const getEmployeeEducation = async (
  employeeId: string,
  educationId: string,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

  const education = await findEmployeeEducationById(
    employeeId,
    educationId
  );

  if (!education) throw new EmployeeEducationNotFoundError();

  return education;
};

export const addEmployeeEducation = async (
  employeeId: string,
  data: CreateEmployeeEducationInput,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);
  return createEducationRepository(employeeId, data);
};

export const editEmployeeEducation = async (
  employeeId: string,
  educationId: string,
  data: UpdateEmployeeEducationInput,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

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
  educationId: string,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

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

export const getEmployeeExperiences = async (employeeId: string, access: EmployeeAccessContext) => {
  await getEmployeeById(employeeId, access);
  return findEmployeeExperiences(employeeId);
};

export const getEmployeeExperience = async (
  employeeId: string,
  experienceId: string,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

  const experience = await findEmployeeExperienceById(
    employeeId,
    experienceId
  );

  if (!experience) throw new EmployeeExperienceNotFoundError();

  return experience;
};

export const addEmployeeExperience = async (
  employeeId: string,
  data: CreateEmployeeExperienceInput,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);
  return createExperienceRepository(employeeId, data);
};

export const editEmployeeExperience = async (
  employeeId: string,
  experienceId: string,
  data: UpdateEmployeeExperienceInput,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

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
  experienceId: string,
  access: EmployeeAccessContext
) => {
  await getEmployeeById(employeeId, access);

  const deleted = await deleteExperienceRepository(
  employeeId,
  experienceId
);

  if (!deleted) throw new EmployeeExperienceNotFoundError();
};