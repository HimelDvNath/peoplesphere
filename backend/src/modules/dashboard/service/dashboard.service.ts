
import * as dashboardRepository from "../repository/dashboard.repository.js";

import type {
  DashboardScope,
  DashboardContext,
} from "../types/dashboard.types.js";

export class DashboardServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = "DashboardServiceError";
  }
}

const ADMIN_ROLES = [
  "SUPER_ADMIN",
  "HR_ADMIN",
  "HR",
];

function resolveDashboardScope(
  roles: string[]
): DashboardScope {
  if (roles.some((role) => ADMIN_ROLES.includes(role))) {
    return "ALL";
  }

  if (roles.includes("MANAGER")) {
    return "TEAM";
  }

  return "SELF";
}

export async function getDashboardSummary(
  context: DashboardContext,
  upcomingDays: number
) {
  if (!context.employee_id) {
    throw new DashboardServiceError(
      "Employee profile is not linked to this user account",
      400
    );
  }

  const scope = resolveDashboardScope(context.roles);

  if (scope === "SELF") {
    const employee =
      await dashboardRepository.getEmployeeDashboard(
        context.employee_id
      );

    if (!employee) {
      throw new DashboardServiceError(
        "Employee profile not found",
        404
      );
    }

    return {
      scope,
      generated_at: new Date().toISOString(),
      data: {
        employee,
      },
    };
  }

  const [
    statistics,
    departments,
    recent_joiners,
    upcoming_birthdays,
  ] = await Promise.all([
    dashboardRepository.getEmployeeStatistics(
      scope,
      context.employee_id
    ),

    dashboardRepository.getDepartmentStatistics(
      scope,
      context.employee_id
    ),

    dashboardRepository.getRecentJoiners(
      scope,
      context.employee_id
    ),

    dashboardRepository.getUpcomingBirthdays(
      scope,
      context.employee_id,
      upcomingDays
    ),
  ]);

  return {
    scope,
    generated_at: new Date().toISOString(),
    data: {
      statistics,
      departments,
      recent_joiners,
      upcoming_birthdays,
    },
  };
}
