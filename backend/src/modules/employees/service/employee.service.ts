
import {
  findEmployeeById,
  findEmployeeByCode,
  findEmployees,
  type EmployeeFilters,
} from "../repository/employee.repository.js";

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
