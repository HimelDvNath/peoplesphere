
import {
  createAttendancePunch as createAttendancePunchRepository,
  findAttendancePunchById,
  findAttendancePunches,
  findLatestAttendancePunch,
} from "../repository/attendance.repository.js";

import type {
  AttendancePunchFilters,
  CreateAttendancePunchInput,
} from "../types/attendance.types.js";

import type {
  EmployeeAccessContext,
} from "../../../global/authorization/employee-access.js";

// =========================================================
// Create attendance punch
// =========================================================

export const createAttendancePunch = async (
  employeeId: string,
  userId: string,
  data: CreateAttendancePunchInput
) => {
  return createAttendancePunchRepository(
    employeeId,
    userId,
    data
  );
};

// =========================================================
// Get attendance punch by ID
// =========================================================

export const getAttendancePunchById = async (
  id: string,
  access: EmployeeAccessContext
) => {
  return findAttendancePunchById(id, access);
};

// =========================================================
// Get attendance punch list
// =========================================================

export const getAttendancePunches = async (
  page: number,
  limit: number,
  filters: AttendancePunchFilters,
  access: EmployeeAccessContext
) => {
  const offset = (page - 1) * limit;

  return findAttendancePunches(
    limit,
    offset,
    filters,
    access
  );
};

// =========================================================
// Get current user's latest punch
// =========================================================

export const getMyLatestAttendancePunch = async (
  employeeId: string
) => {
  return findLatestAttendancePunch(employeeId);
};
