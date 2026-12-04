
import { RequestHandler } from "express";
import {
  getEmployeeById,
  getEmployeeByCode,
  getEmployees,
} from "../service/employee.service.js";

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

  const employee = await getEmployeeById(id);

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

  const employee = await getEmployeeByCode(employeeCode);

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

  const result = await getEmployees(page, limit, filters);

  res.status(200).json({
    success: true,
    message: "Employees retrieved successfully",
    data: result,
  });
};
