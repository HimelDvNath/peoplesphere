export interface Department {
  id: string;
  name: string;
  code: string;
  description: string | null;
  is_active: boolean;
  employee_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface DepartmentListFilters {
  search?: string;
  is_active?: boolean;
  page: number;
  limit: number;
}

export interface DepartmentListResult {
  departments: Department[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateDepartmentInput {
  name: string;
  code: string;
  description?: string | null | undefined;
}

export interface UpdateDepartmentInput {
  name?: string | undefined;
  code?: string | undefined;
  description?: string | null | undefined;
}

export interface UpdateDepartmentStatusInput {
  is_active: boolean;
}