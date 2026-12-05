
export type OnboardingStatus =
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type OnboardingTaskStatus =
  | "PENDING"
  | "COMPLETED"
  | "VERIFIED"
  | "CANCELLED";

export type ExitType =
  | "RESIGNATION"
  | "TERMINATION"
  | "CONTRACT_END"
  | "OTHER";

export type ExitStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "COMPLETED"
  | "CANCELLED";

export type ClearanceStatus =
  | "PENDING"
  | "CLEARED"
  | "NOT_APPLICABLE";

export interface OnboardingFilters {
  employee_id?: string | undefined;
  status?: OnboardingStatus | undefined;
  page: number;
  limit: number;
}

export interface ExitRequestFilters {
  employee_id?: string | undefined;
  status?: ExitStatus | undefined;
  exit_type?: ExitType | undefined;
  page: number;
  limit: number;
}

export interface CreateOnboardingInput {
  employee_id: string;
  start_date: string;
  expected_completion_date?: string | undefined;
  notes?: string | undefined;
}

export interface CreateOnboardingTaskInput {
  title: string;
  description?: string | undefined;
  assigned_to_employee_id?: string | undefined;
  due_date?: string | undefined;
}

export interface CreateExitRequestInput {
  employee_id?: string | undefined;
  exit_type: ExitType;
  reason: string;
  requested_last_working_date: string;
}

export interface ApproveExitInput {
  approved_last_working_date: string;
  hr_remarks?: string | undefined;
}

export interface CreateClearanceInput {
  department_name: string;
  clearance_note?: string | undefined;
}

export interface AuthActor {
  user_id: string;
  employee_id: string | null;
  username: string;
  roles: string[];
}
