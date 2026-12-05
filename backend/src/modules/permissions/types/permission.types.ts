
export interface PermissionRecord {
  id: string;
  name: string;
  module: string;
  description: string | null;
  created_at: Date;
  role_count: number;
}

export interface PermissionListFilters {
  page: number;
  limit: number;
  search?: string | undefined;
  module?: string | undefined;
}

export interface PermissionListResult {
  data: PermissionRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreatePermissionInput {
  name: string;
  module: string;
  description?: string | null | undefined;
}

export interface UpdatePermissionInput {
  name?: string | undefined;
  module?: string | undefined;
  description?: string | null | undefined;
}

export interface RolePermissionRecord {
  id: string;
  name: string;
  module: string;
  description: string | null;
  created_at: Date;
}
