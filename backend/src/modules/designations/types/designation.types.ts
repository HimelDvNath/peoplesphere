export interface Designation {
  id: string;
  name: string;
  code: string;
  level: number;
  description: string | null;
  is_active: boolean;
  employee_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface DesignationListFilters {
  search?: string | undefined;
  is_active?: boolean | undefined;
  page: number;
  limit: number;
}

export interface DesignationListResult {
  designations: Designation[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateDesignationInput {
  name: string;
  code: string;
  level: number;
  description?: string | null | undefined;
}

export interface UpdateDesignationInput {
  name?: string | undefined;
  code?: string | undefined;
  level?: number | undefined;
  description?: string | null | undefined;
}