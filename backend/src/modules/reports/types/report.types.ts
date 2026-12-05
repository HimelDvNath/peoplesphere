
export type ReportScope = "ALL" | "TEAM";

export type EmploymentStatus =
  | "ACTIVE"
  | "PROBATION"
  | "RESIGNED"
  | "TERMINATED";

export interface EmployeeReportFilters {
  from_date?: string | undefined;
  to_date?: string | undefined;
  status?: EmploymentStatus | undefined;
  department_id?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

export interface MonthlyJoiningFilters {
  from_date?: string | undefined;
  to_date?: string | undefined;
}

export interface ReportContext {
  user_id: string;
  employee_id: string;
  roles: string[];
}
