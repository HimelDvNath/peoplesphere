
export const LEAVE_APPLICATION_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
] as const;

export type LeaveApplicationStatus =
  (typeof LEAVE_APPLICATION_STATUSES)[number];

export const LEAVE_TRANSACTION_TYPES = [
  "ALLOCATION",
  "ADJUSTMENT",
  "DEDUCTION",
  "REVERSAL",
] as const;

export type LeaveTransactionType =
  (typeof LEAVE_TRANSACTION_TYPES)[number];

export interface LeaveType {
  id: string;
  name: string;
  code: string;
  description: string | null;
  annual_quota: string;
  max_consecutive_days: string | null;
  is_paid: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateLeaveTypeInput {
  name: string;
  code: string;
  description?: string | undefined;
  annual_quota: number;
  max_consecutive_days?: number | null | undefined;
  is_paid: boolean;
}

export interface UpdateLeaveTypeInput {
  name?: string | undefined;
  description?: string | null | undefined;
  annual_quota?: number | undefined;
  max_consecutive_days?: number | null | undefined;
  is_paid?: boolean | undefined;
  is_active?: boolean | undefined;
}

export interface LeaveApplication {
  id: string;
  employee_id: string;
  employee_code: string;
  employee_name: string;
  leave_type_id: string;
  leave_type_name: string;
  leave_type_code: string;
  start_date: string;
  end_date: string;
  total_days: string;
  reason: string;
  status: LeaveApplicationStatus;
  applied_by_user_id: string;
  reviewed_by_user_id: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateLeaveApplicationInput {
  leave_type_id: string;
  start_date: string;
  end_date: string;
  reason: string;
}

export interface LeaveApplicationFilters {
  employee_id?: string | undefined;
  leave_type_id?: string | undefined;
  status?: LeaveApplicationStatus | undefined;
  from?: string | undefined;
  to?: string | undefined;
}

export interface LeaveApplicationListQuery
  extends LeaveApplicationFilters {
  page: number;
  limit: number;
}

export interface LeaveBalance {
  id: string;
  employee_id: string;
  leave_type_id: string;
  leave_type_name: string;
  leave_type_code: string;
  leave_year: number;
  allocated_days: string;
  used_days: string;
  pending_days: string;
  available_days: string;
}

export interface AllocateLeaveBalanceInput {
  employee_id: string;
  leave_type_id: string;
  leave_year: number;
  days: number;
  description?: string | undefined;
}

export interface ReviewLeaveApplicationInput {
  rejection_reason?: string | undefined;
}

export interface LeaveTransaction {
  id: string;
  leave_balance_id: string;
  leave_application_id: string | null;
  transaction_type: LeaveTransactionType;
  days: string;
  description: string | null;
  performed_by_user_id: string;
  created_at: string;
}
