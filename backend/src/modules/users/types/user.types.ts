
export type AccountStatus =
  | "PENDING"
  | "ACTIVE"
  | "LOCKED"
  | "DISABLED";

export interface UserRecord {
  id: string;
  employee_id: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  username: string;
  account_status: AccountStatus;
  must_change_password: boolean;
  last_login_at: Date | null;
  password_changed_at: Date | null;
  roles: string[];
  created_at: Date;
  updated_at: Date;
}

export interface UserListFilters {
  page: number;
  limit: number;
  search?: string | undefined;
  account_status?: AccountStatus | undefined;
}

export interface UserListResult {
  data: UserRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateUserInput {
  employee_id: string;
  username: string;
  password: string;
}

export interface UpdateUsernameInput {
  username: string;
}

export interface UpdateUserStatusInput {
  account_status: AccountStatus;
}

export interface ResetUserPasswordInput {
  new_password: string;
}

export interface UserSessionRecord {
  id: string;
  created_at: Date;
  expires_at: Date;
  revoked_at: Date | null;
  ip_address: string | null;
  user_agent: string | null;
}
