
import { pool } from "../../../config/database.js";

import type {
  EmployeeReportFilters,
  MonthlyJoiningFilters,
  ReportScope,
} from "../types/report.types.js";

interface BuiltConditions {
  whereClause: string;
  values: unknown[];
}

function buildEmployeeConditions(
  scope: ReportScope,
  employeeId: string,
  filters: EmployeeReportFilters,
  includeStatus = true
): BuiltConditions {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (scope === "TEAM") {
    values.push(employeeId);
    conditions.push(
      `le.reporting_manager_id = $${values.length}`
    );
  }

  if (filters.from_date) {
    values.push(filters.from_date);
    conditions.push(
      `le.joining_date >= $${values.length}::date`
    );
  }

  if (filters.to_date) {
    values.push(filters.to_date);
    conditions.push(
      `le.joining_date <= $${values.length}::date`
    );
  }

  if (includeStatus && filters.status) {
    values.push(filters.status);
    conditions.push(
      `le.employment_status = $${values.length}`
    );
  }

  if (filters.department_id) {
    values.push(filters.department_id);
    conditions.push(
      `jp.department_id = $${values.length}`
    );
  }

  return {
    whereClause:
      conditions.length > 0
        ? `WHERE ${conditions.join(" AND ")}`
        : "",
    values,
  };
}

const latestEmploymentCte = `
  WITH latest_employment AS (
    SELECT DISTINCT ON (ee.employee_id)
      ee.employee_id,
      ee.job_position_id,
      ee.reporting_manager_id,
      ee.joining_date,
      ee.employment_status,
      ee.employment_type,
      ee.probation_end_date,
      ee.confirmation_date,
      ee.created_at
    FROM employee_employments ee
    ORDER BY
      ee.employee_id,
      ee.joining_date DESC,
      ee.created_at DESC
  )
`;

const employeeJoins = `
  FROM latest_employment le

  JOIN employees e
    ON e.id = le.employee_id

  LEFT JOIN job_positions jp
    ON jp.id = le.job_position_id

  LEFT JOIN departments d
    ON d.id = jp.department_id

  LEFT JOIN employees manager
    ON manager.id = le.reporting_manager_id
`;

export async function getEmployeeHeadcountReport(
  scope: ReportScope,
  employeeId: string,
  filters: EmployeeReportFilters
) {
  const built = buildEmployeeConditions(
    scope,
    employeeId,
    filters,
    false
  );

  const result = await pool.query(
    `
      ${latestEmploymentCte}
      SELECT
        COUNT(*)::int AS total_employees,

        COUNT(*) FILTER (
          WHERE le.employment_status = 'ACTIVE'
        )::int AS active_employees,

        COUNT(*) FILTER (
          WHERE le.employment_status = 'PROBATION'
        )::int AS probation_employees,

        COUNT(*) FILTER (
          WHERE le.employment_status = 'RESIGNED'
        )::int AS resigned_employees,

        COUNT(*) FILTER (
          WHERE le.employment_status = 'TERMINATED'
        )::int AS terminated_employees

      FROM latest_employment le

      LEFT JOIN job_positions jp
        ON jp.id = le.job_position_id

      ${built.whereClause}
    `,
    built.values
  );

  return result.rows[0] ?? {
    total_employees: 0,
    active_employees: 0,
    probation_employees: 0,
    resigned_employees: 0,
    terminated_employees: 0,
  };
}

export async function getEmployeeDirectoryReport(
  scope: ReportScope,
  employeeId: string,
  filters: EmployeeReportFilters
) {
  const built = buildEmployeeConditions(
    scope,
    employeeId,
    filters
  );

  const countResult = await pool.query(
    `
      ${latestEmploymentCte}
      SELECT COUNT(*)::int AS total
      ${employeeJoins}
      ${built.whereClause}
    `,
    built.values
  );

  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const offset = (page - 1) * limit;

  const dataResult = await pool.query(
    `
      ${latestEmploymentCte}
      SELECT
        e.id AS employee_id,
        e.employee_code,
        e.first_name,
        e.last_name,
        e.personal_email,
        e.phone,
        e.date_of_birth,

        le.joining_date,
        le.employment_type,
        le.employment_status,
        le.probation_end_date,
        le.confirmation_date,

        jp.id AS job_position_id,
        jp.title AS job_position,

        d.id AS department_id,
        d.name AS department_name,

        manager.id AS reporting_manager_id,
        manager.employee_code AS reporting_manager_code,
        manager.first_name AS reporting_manager_first_name,
        manager.last_name AS reporting_manager_last_name

      ${employeeJoins}

      ${built.whereClause}

      ORDER BY
        le.joining_date DESC,
        e.employee_code ASC

      LIMIT $${built.values.length + 1}
      OFFSET $${built.values.length + 2}
    `,
    [...built.values, limit, offset]
  );

  const total = Number(countResult.rows[0]?.total ?? 0);

  return {
    data: dataResult.rows,
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  };
}

export async function getDepartmentEmployeeReport(
  scope: ReportScope,
  employeeId: string,
  filters: EmployeeReportFilters
) {
  const built = buildEmployeeConditions(
    scope,
    employeeId,
    filters
  );

  const result = await pool.query(
    `
      ${latestEmploymentCte}
      SELECT
        d.id AS department_id,
        d.name AS department_name,

        COUNT(*)::int AS total_employees,

        COUNT(*) FILTER (
          WHERE le.employment_status = 'ACTIVE'
        )::int AS active_employees,

        COUNT(*) FILTER (
          WHERE le.employment_status = 'PROBATION'
        )::int AS probation_employees,

        COUNT(*) FILTER (
          WHERE le.employment_status = 'RESIGNED'
        )::int AS resigned_employees,

        COUNT(*) FILTER (
          WHERE le.employment_status = 'TERMINATED'
        )::int AS terminated_employees

      FROM latest_employment le

      JOIN job_positions jp
        ON jp.id = le.job_position_id

      JOIN departments d
        ON d.id = jp.department_id

      ${built.whereClause}

      GROUP BY d.id, d.name

      ORDER BY total_employees DESC, d.name ASC
    `,
    built.values
  );

  return result.rows;
}

export async function getMonthlyJoiningReport(
  scope: ReportScope,
  employeeId: string,
  filters: MonthlyJoiningFilters
) {
  const values: unknown[] = [];

  const conditions: string[] = [
    "le.employment_status IN ('ACTIVE', 'PROBATION', 'RESIGNED', 'TERMINATED')",
  ];

  if (scope === "TEAM") {
    values.push(employeeId);
    conditions.push(
      `le.reporting_manager_id = $${values.length}`
    );
  }

  if (filters.from_date) {
    values.push(filters.from_date);
    conditions.push(
      `le.joining_date >= $${values.length}::date`
    );
  } else {
    conditions.push(
      "le.joining_date >= date_trunc('month', CURRENT_DATE) - INTERVAL '11 months'"
    );
  }

  if (filters.to_date) {
    values.push(filters.to_date);
    conditions.push(
      `le.joining_date <= $${values.length}::date`
    );
  } else {
    conditions.push(
      "le.joining_date <= CURRENT_DATE"
    );
  }

  const result = await pool.query(
    `
      WITH latest_employment AS (
        SELECT DISTINCT ON (ee.employee_id)
          ee.employee_id,
          ee.reporting_manager_id,
          ee.joining_date,
          ee.employment_status,
          ee.created_at
        FROM employee_employments ee
        ORDER BY
          ee.employee_id,
          ee.joining_date DESC,
          ee.created_at DESC
      ),
      monthly_data AS (
        SELECT
          date_trunc('month', le.joining_date)::date AS month,
          COUNT(*)::int AS total_joiners
        FROM latest_employment le
        WHERE ${conditions.join(" AND ")}
        GROUP BY date_trunc('month', le.joining_date)
      )
      SELECT
        TO_CHAR(month, 'YYYY-MM') AS month,
        total_joiners
      FROM monthly_data
      ORDER BY month ASC
    `,
    values
  );

  return result.rows;
}
