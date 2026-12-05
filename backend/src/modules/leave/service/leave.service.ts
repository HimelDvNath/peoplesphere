
import {
  allocateLeaveBalance as allocateLeaveBalanceRepository,
  approveLeaveApplication as approveLeaveApplicationRepository,
  cancelLeaveApplication as cancelLeaveApplicationRepository,
  cancelApprovedLeaveApplication as cancelApprovedLeaveApplicationRepository,
  createLeaveApplication as createLeaveApplicationRepository,
  createLeaveType as createLeaveTypeRepository,
  findActiveLeaveTypes,
  findEmployeeLeaveBalances,
  findLeaveApplicationById,
  findLeaveApplications,
  findLeaveBalanceTransactions,
  findLeaveTypeById,
  findLeaveTypes,
  rejectLeaveApplication as rejectLeaveApplicationRepository,
  updateLeaveType as updateLeaveTypeRepository,
} from "../repository/leave.repository.js";

import type {
  AllocateLeaveBalanceInput,
  CreateLeaveApplicationInput,
  CreateLeaveTypeInput,
  LeaveApplicationFilters,
  UpdateLeaveTypeInput,
} from "../types/leave.types.js";

import type {
  EmployeeAccessContext,
} from "../../../global/authorization/employee-access.js";

export class LeaveServiceError extends Error {
  constructor(
    public readonly code: string,
    public readonly statusCode: number
  ) {
    super(code);
    this.name = "LeaveServiceError";
  }
}

const throwLeaveError = (error: unknown): never => {
  if (!(error instanceof Error)) {
    throw error;
  }

  const code = error.message;

  const statusMap: Record<string, number> = {
    EMPLOYEE_NOT_FOUND: 404,
    NO_ACTIVE_EMPLOYMENT: 403,
    LEAVE_TYPE_NOT_FOUND: 404,
    MAX_CONSECUTIVE_DAYS_EXCEEDED: 400,
    CROSS_YEAR_LEAVE_NOT_ALLOWED: 400,
    LEAVE_BALANCE_NOT_ALLOCATED: 400,
    LEAVE_DATE_OVERLAP: 409,
    INSUFFICIENT_LEAVE_BALANCE: 400,
    LEAVE_APPLICATION_NOT_FOUND: 404,
    LEAVE_APPLICATION_NOT_PENDING: 409,
    ONLY_PENDING_APPLICATION_CAN_BE_CANCELLED: 409,
    ONLY_APPROVED_APPLICATION_CAN_BE_CANCELLED: 409,
    LEAVE_BALANCE_REVERSAL_WOULD_BE_NEGATIVE: 409,
    BALANCE_ALLOCATION_FAILED: 500,
  };

  const statusCode = statusMap[code];

  if (statusCode) {
    throw new LeaveServiceError(code, statusCode);
  }

  throw error;
};

const getInclusiveCalendarDays = (
  startDate: string,
  endDate: string
): number => {
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime())
  ) {
    throw new LeaveServiceError("INVALID_DATE", 400);
  }

  const days =
    Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;

  if (days <= 0) {
    throw new LeaveServiceError("INVALID_DATE_RANGE", 400);
  }

  return days;
};


// =========================================================
// Leave types
// =========================================================

export const getLeaveTypes = async () => findLeaveTypes();

export const getActiveLeaveTypes = async () => findActiveLeaveTypes();

export const getLeaveTypeById = async (id: string) => {
  const leaveType = await findLeaveTypeById(id);

  if (!leaveType) {
    throw new LeaveServiceError("LEAVE_TYPE_NOT_FOUND", 404);
  }

  return leaveType;
};

export const createLeaveType = async (
  data: CreateLeaveTypeInput
) => {
  try {
    return await createLeaveTypeRepository(data);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("duplicate key")
    ) {
      throw new LeaveServiceError("LEAVE_TYPE_CODE_ALREADY_EXISTS", 409);
    }

    throw error;
  }
};

export const updateLeaveType = async (
  id: string,
  data: UpdateLeaveTypeInput
) => {
  const existing = await findLeaveTypeById(id);

  if (!existing) {
    throw new LeaveServiceError("LEAVE_TYPE_NOT_FOUND", 404);
  }

  return updateLeaveTypeRepository(id, data);
};


// =========================================================
// Balances
// =========================================================

export const getEmployeeLeaveBalances = async (
  employeeId: string,
  year: number
) => findEmployeeLeaveBalances(employeeId, year);

export const getEmployeeLeaveTransactions = async (
  employeeId: string,
  year: number
) => findLeaveBalanceTransactions(employeeId, year);

export const allocateLeaveBalance = async (
  data: AllocateLeaveBalanceInput,
  performedByUserId: string
) => {
  try {
    return await allocateLeaveBalanceRepository(
      data,
      performedByUserId
    );
  } catch (error) {
    throwLeaveError(error);
  }
};


// =========================================================
// Applications
// =========================================================

export const applyForLeave = async (
  employeeId: string,
  userId: string,
  data: CreateLeaveApplicationInput
) => {
  const totalDays = getInclusiveCalendarDays(
    data.start_date,
    data.end_date
  );

  try {
    return await createLeaveApplicationRepository(
      employeeId,
      userId,
      data,
      totalDays
    );
  } catch (error) {
    throwLeaveError(error);
  }
};

export const getLeaveApplications = async (
  page: number,
  limit: number,
  filters: LeaveApplicationFilters,
  access: EmployeeAccessContext
) => {
  const offset = (page - 1) * limit;

  return findLeaveApplications(
    limit,
    offset,
    filters,
    access
  );
};

export const getLeaveApplicationById = async (
  id: string,
  access: EmployeeAccessContext
) => {
  const application = await findLeaveApplicationById(id, access);

  if (!application) {
    throw new LeaveServiceError("LEAVE_APPLICATION_NOT_FOUND", 404);
  }

  return application;
};

export const approveLeaveApplication = async (
  id: string,
  reviewerUserId: string
) => {
  try {
    return await approveLeaveApplicationRepository(
      id,
      reviewerUserId
    );
  } catch (error) {
    throwLeaveError(error);
  }
};

export const rejectLeaveApplication = async (
  id: string,
  reviewerUserId: string,
  rejectionReason?: string
) => {
  if (!rejectionReason?.trim()) {
    throw new LeaveServiceError(
      "REJECTION_REASON_REQUIRED",
      400
    );
  }

  try {
    return await rejectLeaveApplicationRepository(
      id,
      reviewerUserId,
      rejectionReason.trim()
    );
  } catch (error) {
    throwLeaveError(error);
  }
};

export const cancelLeaveApplication = async (
  id: string,
  employeeId: string
) => {
  try {
    return await cancelLeaveApplicationRepository(
      id,
      employeeId
    );
  } catch (error) {
    throwLeaveError(error);
  }
};

export const cancelApprovedLeaveApplication = async (
  id: string,
  performedByUserId: string
) => {
  try {
    return await cancelApprovedLeaveApplicationRepository(id, performedByUserId);
  } catch (error) {
    throwLeaveError(error);
  }
};
