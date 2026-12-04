
import { pool } from "../../../config/database.js";

export interface EmployeeRecord {
  id: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  personal_email: string | null;
  phone: string;
  date_of_birth: string | null;
  gender: string | null;
  blood_group: string | null;
  marital_status: string | null;
  profile_image_url: string | null;
  created_at: Date;
  updated_at: Date;
}

export const findEmployeeById = async (
  id: string
): Promise<EmployeeRecord | null> => {
  const query = `
    SELECT
      id,
      employee_code,
      first_name,
      last_name,
      personal_email,
      phone,
      date_of_birth,
      gender,
      blood_group,
      marital_status,
      profile_image_url,
      created_at,
      updated_at
    FROM employees
    WHERE id = $1
    LIMIT 1
  `;

  const result = await pool.query<EmployeeRecord>(query, [id]);

  return result.rows[0] ?? null;
};

export const findEmployeeByCode = async (
  employeeCode: string
): Promise<EmployeeRecord | null> => {
  const query = `
    SELECT
      id,
      employee_code,
      first_name,
      last_name,
      personal_email,
      phone,
      date_of_birth,
      gender,
      blood_group,
      marital_status,
      profile_image_url,
      created_at,
      updated_at
    FROM employees
    WHERE employee_code = $1
    LIMIT 1
  `;

  const result = await pool.query<EmployeeRecord>(query, [
    employeeCode,
  ]);

  return result.rows[0] ?? null;
};



export interface EmployeeFilters {
  search?: string;
  departmentId?: string;
  designationId?: string;
  employmentStatus?: string;
}

export interface EmployeeListResult {
  employees: EmployeeRecord[];
  total: number;
}

export const findEmployees = async (
  limit: number,
  offset: number,
  filters: EmployeeFilters = {}
): Promise<EmployeeListResult> => {
  const conditions: string[] = [];
  const values: (string | number)[] = [];

  // Search by employee code, name, email or phone
  if (filters.search?.trim()) {
    values.push(`%${filters.search.trim()}%`);
    const index = values.length;

    conditions.push(`(
      e.employee_code ILIKE $${index}
      OR e.first_name ILIKE $${index}
      OR e.last_name ILIKE $${index}
      OR CONCAT(e.first_name, ' ', e.last_name) ILIKE $${index}
      OR e.personal_email ILIKE $${index}
      OR e.phone ILIKE $${index}
    )`);
  }

  // Filter by department
  if (filters.departmentId) {
    values.push(filters.departmentId);
    conditions.push(`jp.department_id = $${values.length}`);
  }

  // Filter by designation
  if (filters.designationId) {
    values.push(filters.designationId);
    conditions.push(`jp.designation_id = $${values.length}`);
  }

  // Filter by employment status
  if (filters.employmentStatus) {
    values.push(filters.employmentStatus);
    conditions.push(`ee.employment_status = $${values.length}`);
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

  // Select the latest employment record for each employee.
  const fromClause = `
    FROM employees e

    LEFT JOIN LATERAL (
      SELECT
        employment_status,
        job_position_id
      FROM employee_employments
      WHERE employee_id = e.id
      ORDER BY joining_date DESC, created_at DESC
      LIMIT 1
    ) ee ON TRUE

    LEFT JOIN job_positions jp
      ON jp.id = ee.job_position_id
  `;

  const employeesQuery = `
    SELECT
      e.id,
      e.employee_code,
      e.first_name,
      e.last_name,
      e.personal_email,
      e.phone,
      e.date_of_birth,
      e.gender,
      e.blood_group,
      e.marital_status,
      e.profile_image_url,
      e.created_at,
      e.updated_at

    ${fromClause}

    ${whereClause}

    ORDER BY e.created_at DESC, e.id DESC

    LIMIT $${values.length + 1}
    OFFSET $${values.length + 2}
  `;

  const countQuery = `
    SELECT COUNT(*)::int AS total

    ${fromClause}

    ${whereClause}
  `;

  const [employeesResult, countResult] = await Promise.all([
    pool.query<EmployeeRecord>(employeesQuery, [
      ...values,
      limit,
      offset,
    ]),

    pool.query<{ total: number }>(countQuery, values),
  ]);

  return {
    employees: employeesResult.rows,
    total: countResult.rows[0]?.total ?? 0,
  };
};


