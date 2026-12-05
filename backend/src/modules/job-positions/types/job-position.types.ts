
export type EmploymentType =
  | "PERMANENT"
  | "CONTRACTUAL"
  | "INTERN"
  | "PART_TIME";

export interface JobPositionRecord {
  id: string;
  department_id: string;
  department_name: string;
  designation_id: string;
  designation_name: string;
  position_code: string;
  description: string | null;
  employment_type: EmploymentType | null;
  reports_to_position_id: string | null;
  reports_to_position_code: string | null;
  is_active: boolean;
  employee_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface JobPositionListFilters {
  page: number;
  limit: number;
  search?: string | undefined;
  department_id?: string | undefined;
  designation_id?: string | undefined;
  employment_type?: EmploymentType | undefined;
  is_active?: boolean | undefined;
}

export interface JobPositionListResult {
  data: JobPositionRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateJobPositionInput {
  department_id: string;
  designation_id: string;
  position_code: string;
  description?: string | null | undefined;
  employment_type?: EmploymentType | null | undefined;
  reports_to_position_id?: string | null | undefined;
}

export interface UpdateJobPositionInput {
  department_id?: string | undefined;
  designation_id?: string | undefined;
  position_code?: string | undefined;
  description?: string | null | undefined;
  employment_type?: EmploymentType | null | undefined;
  reports_to_position_id?: string | null | undefined;
}

export interface UpdateJobPositionStatusInput {
  is_active: boolean;
}
