
export type DashboardScope = "ALL" | "TEAM" | "SELF";

export interface DashboardQuery {
  upcoming_days?: number | undefined;
}

export interface DashboardContext {
  user_id: string;
  employee_id: string;
  roles: string[];
}

export interface DashboardSummary {
  scope: DashboardScope;
  generated_at: string;
  data: Record<string, unknown>;
}
