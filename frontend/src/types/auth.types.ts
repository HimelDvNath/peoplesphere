export type AccountStatus = "ACTIVE" | "DISABLED" | "LOCKED";

export type SystemRole =
  | "SUPER_ADMIN"
  | "HR_ADMIN"
  | "HR"
  | "MANAGER"
  | "EMPLOYEE";

export interface AuthUser {
  user_id: string;
  employee_id: string | null;
  username: string;
  first_name: string;
  last_name: string;
  account_status: AccountStatus;
  must_change_password: boolean;
  session_id: string;
  roles: SystemRole[];
  permissions: string[];
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}