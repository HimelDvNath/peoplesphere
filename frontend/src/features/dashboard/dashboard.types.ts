
export interface DashboardStatistics {
  [key: string]: number | string | null | undefined;
}

export interface DashboardDepartment {
  id?: string;
  department_id?: string;
  name?: string;
  department_name?: string;
  employee_count?: number;
  total_employees?: number;
}

export interface DashboardRecentJoiner {
  employee_id?: string;
  employee_code?: string;
  first_name?: string;
  last_name?: string;
  employee_name?: string;
  department_name?: string | null;
  designation_name?: string | null;
  joining_date?: string | null;
}

export interface DashboardUpcomingBirthday {
  employee_id?: string;
  employee_code?: string;
  first_name?: string;
  last_name?: string;
  employee_name?: string;
  department_name?: string | null;
  date_of_birth?: string | null;
  birthday?: string | null;
}

export interface DashboardData {
  statistics?: DashboardStatistics;
  departments?: DashboardDepartment[];
  recent_joiners?: DashboardRecentJoiner[];
  upcoming_birthdays?: DashboardUpcomingBirthday[];
}
