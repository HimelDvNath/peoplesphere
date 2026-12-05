
import { pool } from "../../../config/database.js";

import type {
  DashboardScope,
} from "../types/dashboard.types.js";

function getEmployeeScopeCondition(scope: DashboardScope) {
  if (scope === "TEAM") {
    return "le.reporting_manager_id = $1";
  }

  return "TRUE";
}

function getScopeValues(
  scope: DashboardScope,
  employeeId: string
): unknown[] {
  return scope === "TEAM" ? [employeeId] : [];
}

export async function getEmployeeStatistics(
  scope: DashboardScope,
  employeeId: string
) {
  const scopeCondition = getEmployeeScopeCondition(scope);
  const values = getScopeValues(scope, employeeId);

  const result = await pool.query(
    `
      WITH latest_employment AS (
        SELECT DISTINCT ON (ee.employee_id)
          ee.employee_id,
          ee.reporting_manager_id,
          ee.employment_status,
          ee.joining_date,
          ee.created_at
        FROM employee_employments ee
        ORDER BY
          ee.employee_id,
          ee.joining_date DESC,
          ee.created_at DESC
      )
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
      WHERE ${scopeCondition}
    `,
    values
  );

  return result.rows[0] ?? {
    total_employees: 0,
    active_employees: 0,
    probation_employees: 0,
    resigned_employees: 0,
    terminated_employees: 0,
  };
}

export async function getDepartmentStatistics(
  scope: DashboardScope,
  employeeId: string
) {
  const scopeCondition = getEmployeeScopeCondition(scope);
  const values = getScopeValues(scope, employeeId);

  const result = await pool.query(
    `
      WITH latest_employment AS (
        SELECT DISTINCT ON (ee.employee_id)
          ee.employee_id,
          ee.job_position_id,
          ee.reporting_manager_id,
          ee.employment_status,
          ee.joining_date,
          ee.created_at
        FROM employee_employments ee
        ORDER BY
          ee.employee_id,
          ee.joining_date DESC,
          ee.created_at DESC
      )
      SELECT
        d.id AS department_id,
        d.name AS department_name,
        COUNT(*)::int AS employee_count

      FROM latest_employment le

      JOIN job_positions jp
        ON jp.id = le.job_position_id

      JOIN departments d
        ON d.id = jp.department_id

      WHERE ${scopeCondition}
        AND le.employment_status IN ('ACTIVE', 'PROBATION')

      GROUP BY d.id, d.name
      ORDER BY employee_count DESC, d.name ASC
    `,
    values
  );

  return result.rows;
}

export async function getRecentJoiners(
  scope: DashboardScope,
  employeeId: string,
  limit = 10
) {
  const scopeCondition = getEmployeeScopeCondition(scope);
  const values = getScopeValues(scope, employeeId);

  values.push(limit);

  const result = await pool.query(
    `
      WITH latest_employment AS (
        SELECT DISTINCT ON (ee.employee_id)
          ee.employee_id,
          ee.job_position_id,
          ee.reporting_manager_id,
          ee.joining_date,
          ee.employment_status,
          ee.created_at
        FROM employee_employments ee
        ORDER BY
          ee.employee_id,
          ee.joining_date DESC,
          ee.created_at DESC
      )
      SELECT
        e.id AS employee_id,
        e.employee_code,
        e.first_name,
        e.last_name,
        le.joining_date,
        le.employment_status,
        jp.title AS job_position,
        d.name AS department_name

      FROM latest_employment le

      JOIN employees e
        ON e.id = le.employee_id

      LEFT JOIN job_positions jp
        ON jp.id = le.job_position_id

      LEFT JOIN departments d
        ON d.id = jp.department_id

      WHERE ${scopeCondition}
        AND le.employment_status IN ('ACTIVE', 'PROBATION')

      ORDER BY le.joining_date DESC, e.employee_code ASC
      LIMIT $${values.length}
    `,
    values
  );

  return result.rows;
}

export async function getUpcomingBirthdays(
  scope: DashboardScope,
  employeeId: string,
  upcomingDays: number
) {
  const scopeCondition = getEmployeeScopeCondition(scope);
  const values = getScopeValues(scope, employeeId);

  values.push(upcomingDays);

  const result = await pool.query(
    `
      WITH latest_employment AS (
        SELECT DISTINCT ON (ee.employee_id)
          ee.employee_id,
          ee.reporting_manager_id,
          ee.employment_status,
          ee.joining_date,
          ee.created_at
        FROM employee_employments ee
        ORDER BY
          ee.employee_id,
          ee.joining_date DESC,
          ee.created_at DESC
      ),
      upcoming_dates AS (
        SELECT
          generated_date::date AS birthday_date
        FROM generate_series(
          CURRENT_DATE,
          CURRENT_DATE + $${values.length}::int,
          INTERVAL '1 day'
        ) AS generated_date
      )
      SELECT
        e.id AS employee_id,
        e.employee_code,
        e.first_name,
        e.last_name,
        e.profile_image_url,
        e.date_of_birth,
        ud.birthday_date,
        EXTRACT(
          YEAR FROM AGE(ud.birthday_date, e.date_of_birth)
        )::int AS upcoming_age

      FROM latest_employment le

      JOIN employees e
        ON e.id = le.employee_id

      JOIN upcoming_dates ud
        ON EXTRACT(MONTH FROM ud.birthday_date) =
           EXTRACT(MONTH FROM e.date_of_birth)
       AND EXTRACT(DAY FROM ud.birthday_date) =
           EXTRACT(DAY FROM e.date_of_birth)

      WHERE ${scopeCondition}
        AND le.employment_status IN ('ACTIVE', 'PROBATION')
        AND e.date_of_birth IS NOT NULL

      ORDER BY ud.birthday_date ASC, e.first_name ASC
    `,
    values
  );

  return result.rows;
}

export async function getEmployeeDashboard(
  employeeId: string
) {
  const result = await pool.query(
    `
      SELECT
        e.id AS employee_id,
        e.employee_code,
        e.first_name,
        e.last_name,
        e.personal_email,
        e.phone,
        e.profile_image_url,
        e.date_of_birth,

        ee.id AS employment_id,
        ee.joining_date,
        ee.employment_type,
        ee.employment_status,
        ee.probation_end_date,
        ee.confirmation_date,

        jp.id AS job_position_id,
        jp.title AS job_position,

        d.id AS department_id,
        d.name AS department_name,

        manager.id AS reporting_manager_id,
        manager.employee_code AS reporting_manager_code,
        manager.first_name AS reporting_manager_first_name,
        manager.last_name AS reporting_manager_last_name

      FROM employees e

      LEFT JOIN LATERAL (
        SELECT *
        FROM employee_employments employment
        WHERE employment.employee_id = e.id
        ORDER BY
          employment.joining_date DESC,
          employment.created_at DESC
        LIMIT 1
      ) ee ON TRUE

      LEFT JOIN job_positions jp
        ON jp.id = ee.job_position_id

      LEFT JOIN departments d
        ON d.id = jp.department_id

      LEFT JOIN employees manager
        ON manager.id = ee.reporting_manager_id

      WHERE e.id = $1
      LIMIT 1
    `,
    [employeeId]
  );

  return result.rows[0] ?? null;
}
