
import type { AuthenticatedUser } from "../../modules/auth/types/auth.types.js";

export type EmployeeAccessScope = "ALL" | "TEAM" | "SELF";

export interface EmployeeAccessContext {
  scope: EmployeeAccessScope;
  employeeId: string;
}

const ALL_ACCESS_ROLES = [
  "SUPER_ADMIN",
  "HR_ADMIN",
  "HR",
] as const;

export function getEmployeeAccessContext(
  user: AuthenticatedUser,
): EmployeeAccessContext {
  if (user.roles.some((role) => ALL_ACCESS_ROLES.includes(
    role as (typeof ALL_ACCESS_ROLES)[number],
  ))) {
    return {
      scope: "ALL",
      employeeId: user.employee_id,
    };
  }

  if (user.roles.includes("MANAGER")) {
    return {
      scope: "TEAM",
      employeeId: user.employee_id,
    };
  }

  return {
    scope: "SELF",
    employeeId: user.employee_id,
  };
}

export function canManageEmployeeRecords(
  user: AuthenticatedUser,
): boolean {
  return user.roles.some((role) =>
    ALL_ACCESS_ROLES.includes(
      role as (typeof ALL_ACCESS_ROLES)[number],
    ),
  );
}
