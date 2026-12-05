
export interface RoleRecord {
  id: string;
  name: string;
  description: string | null;
  is_system_role: boolean;
  user_count: number;
  permission_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface RoleListFilters {
  page: number;
  limit: number;
  search?: string | undefined;
}

export interface RoleListResult {
  data: RoleRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateRoleInput {
  name: string;
  description?: string | null | undefined;
}

export interface UpdateRoleInput {
  name?: string | undefined;
  description?: string | null | undefined;
}
