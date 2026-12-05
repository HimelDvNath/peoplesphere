
export interface LoginInput {
  username: string;
  password: string;
}

export interface ChangePasswordInput {
  current_password: string;
  new_password: string;
}

export interface LoginUserRecord {
  id: string;
  employee_id: string;
  username: string;
  password_hash: string | null;
  account_status: "PENDING" | "ACTIVE" | "LOCKED" | "DISABLED";
  must_change_password: boolean;
  first_name: string;
  last_name: string;
}

export interface AuthenticatedUser {
  user_id: string;
  employee_id: string;
  username: string;
  first_name: string;
  last_name: string;
  account_status: string;
  must_change_password: boolean;
  session_id: string;
  roles: string[];
  permissions: string[];
}

export interface AuthTokenPayload {
  sub: string;
  sid: string;
}

export interface CreatedSession {
  id: string;
  user_id: string;
  expires_at: Date;
}

export interface RotatedSession {
  id: string;
  user_id: string;
  account_status: string;
}
