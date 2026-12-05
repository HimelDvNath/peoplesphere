
import * as reportRepository from "../repository/report.repository.js";

import type {
  EmployeeReportFilters,
  MonthlyJoiningFilters,
  ReportContext,
  ReportScope,
} from "../types/report.types.js";

export class ReportServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = "ReportServiceError";
  }
}

const ADMIN_ROLES = [
  "SUPER_ADMIN",
  "HR_ADMIN",
  "HR",
];

function resolveReportScope(
  roles: string[]
): ReportScope {
  if (roles.some((role) => ADMIN_ROLES.includes(role))) {
    return "ALL";
  }

  if (roles.includes("MANAGER")) {
    return "TEAM";
  }

  throw new ReportServiceError(
    "You are not allowed to access reports",
    403
  );
}

function getReportContext(context: ReportContext) {
  if (!context.employee_id) {
    throw new ReportServiceError(
      "Employee profile is not linked to this user account",
      400
    );
  }

  return {
    scope: resolveReportScope(context.roles),
    employeeId: context.employee_id,
  };
}

export async function getEmployeeHeadcountReport(
  context: ReportContext,
  filters: EmployeeReportFilters
) {
  const { scope, employeeId } = getReportContext(context);

  const data = await reportRepository.getEmployeeHeadcountReport(
    scope,
    employeeId,
    filters
  );

  return {
    scope,
    generated_at: new Date().toISOString(),
    filters,
    data,
  };
}

export async function getEmployeeDirectoryReport(
  context: ReportContext,
  filters: EmployeeReportFilters
) {
  const { scope, employeeId } = getReportContext(context);

  const result = await reportRepository.getEmployeeDirectoryReport(
    scope,
    employeeId,
    filters
  );

  return {
    scope,
    generated_at: new Date().toISOString(),
    filters,
    ...result,
  };
}

export async function getDepartmentEmployeeReport(
  context: ReportContext,
  filters: EmployeeReportFilters
) {
  const { scope, employeeId } = getReportContext(context);

  const data = await reportRepository.getDepartmentEmployeeReport(
    scope,
    employeeId,
    filters
  );

  return {
    scope,
    generated_at: new Date().toISOString(),
    filters,
    data,
  };
}

export async function getMonthlyJoiningReport(
  context: ReportContext,
  filters: MonthlyJoiningFilters
) {
  const { scope, employeeId } = getReportContext(context);

  const data = await reportRepository.getMonthlyJoiningReport(
    scope,
    employeeId,
    filters
  );

  return {
    scope,
    generated_at: new Date().toISOString(),
    filters,
    data,
  };
}
