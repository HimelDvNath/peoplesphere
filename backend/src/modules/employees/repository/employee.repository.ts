
import { pool } from "../../../config/database.js";
import type {
  UpdateEmployeeInput,
  CreateEmploymentInput,
  UpdateEmploymentInput,
  UpdateEmploymentStatusInput,
  CreateEmployeeAddressInput,
  UpdateEmployeeAddressInput,
  CreateEmployeeDocumentInput,
  UpdateEmployeeDocumentInput,
  CreateEmployeeEducationInput,
  UpdateEmployeeEducationInput,
  CreateEmployeeExperienceInput,
  UpdateEmployeeExperienceInput,
} from "../../../global/validation/employee.validation.js";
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
  accessScope?: "ALL" | "TEAM" | "SELF";
  currentEmployeeId?: string;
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

  // Data-level authorization
if (filters.accessScope === "SELF" && filters.currentEmployeeId) {
  values.push(filters.currentEmployeeId);
  conditions.push(`e.id = $${values.length}`);
}

if (filters.accessScope === "TEAM" && filters.currentEmployeeId) {
  values.push(filters.currentEmployeeId);
  const managerIdIndex = values.length;

  conditions.push(`
    (
      e.id = $${managerIdIndex}
      OR EXISTS (
        SELECT 1
        FROM employee_employments access_ee
        WHERE access_ee.employee_id = e.id
          AND access_ee.reporting_manager_id = $${managerIdIndex}
          AND access_ee.employment_status IN ('PROBATION', 'ACTIVE')
      )
    )
  `);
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

export const canAccessEmployee = async (
  employeeId: string,
  currentEmployeeId: string,
  scope: "ALL" | "TEAM" | "SELF",
): Promise<boolean> => {
  if (scope === "ALL") {
    return true;
  }

  if (scope === "SELF") {
    return employeeId === currentEmployeeId;
  }

  const result = await pool.query<{ allowed: boolean }>(
    `
      SELECT EXISTS (
        SELECT 1
        FROM employees e
        WHERE e.id = $1
          AND (
            e.id = $2
            OR EXISTS (
              SELECT 1
              FROM employee_employments ee
              WHERE ee.employee_id = e.id
                AND ee.reporting_manager_id = $2
                AND ee.employment_status IN ('PROBATION', 'ACTIVE')
            )
          )
      ) AS allowed
    `,
    [employeeId, currentEmployeeId],
  );

  return result.rows[0]?.allowed === true;
};
// Update personal information
export const updateEmployee = async (
  id: string,
  data: UpdateEmployeeInput
): Promise<EmployeeRecord | null> => {
  const fields = Object.keys(data) as (keyof UpdateEmployeeInput)[];
  const values = fields.map((field) => data[field]);

  const setClause = fields
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  const query = `
    UPDATE employees
    SET ${setClause},
        updated_at = NOW()
    WHERE id = $${values.length + 1}
    RETURNING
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
  `;

  const result = await pool.query<EmployeeRecord>(query, [
    ...values,
    id,
  ]);

  return result.rows[0] ?? null;
};

// Get employment history
export const findEmploymentHistory = async (employeeId: string) => {
  const query = `
    SELECT
      ee.id,
      ee.employee_id,
      ee.job_position_id,
      jp.position_code,
      jp.department_id,
      d.name AS department_name,
      jp.designation_id,
      ds.name AS designation_name,
      ee.reporting_manager_id,
      CASE
        WHEN manager.id IS NOT NULL
        THEN CONCAT(manager.first_name, ' ', manager.last_name)
        ELSE NULL
      END AS reporting_manager_name,
      ee.joining_date,
      ee.employment_type,
      ee.employment_status,
      ee.probation_end_date,
      ee.confirmation_date,
      ee.resignation_date,
      ee.termination_date,
      ee.created_at,
      ee.updated_at
    FROM employee_employments ee
    LEFT JOIN job_positions jp ON jp.id = ee.job_position_id
    LEFT JOIN departments d ON d.id = jp.department_id
    LEFT JOIN designations ds ON ds.id = jp.designation_id
    LEFT JOIN employees manager ON manager.id = ee.reporting_manager_id
    WHERE ee.employee_id = $1
    ORDER BY ee.joining_date DESC, ee.created_at DESC
  `;

  const result = await pool.query(query, [employeeId]);

  return result.rows;
};

// Create employment record
export const createEmployment = async (
  employeeId: string,
  data: CreateEmploymentInput
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const employee = await client.query(
      `SELECT id FROM employees WHERE id = $1 FOR UPDATE`,
      [employeeId]
    );
    if (!employee.rows[0]) throw new Error("Employee not found");

    await client.query(
      `UPDATE employee_employments
       SET employment_status = 'RESIGNED',
           resignation_date = COALESCE(resignation_date, CURRENT_DATE),
           updated_at = NOW()
       WHERE employee_id = $1
         AND employment_status IN ('PROBATION', 'ACTIVE')`,
      [employeeId]
    );

    const result = await client.query(
      `INSERT INTO employee_employments (
      employee_id,
      job_position_id,
      reporting_manager_id,
      joining_date,
      employment_type,
      employment_status,
      probation_end_date,
      confirmation_date
    )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`
    , [
      employeeId,
      data.job_position_id,
      data.reporting_manager_id ?? null,
      data.joining_date,
      data.employment_type,
      data.employment_status,
      data.probation_end_date ?? null,
      data.confirmation_date ?? null,
    ]);

    await client.query(
      `UPDATE users
       SET account_status = 'ACTIVE', updated_at = NOW()
       WHERE employee_id = $1
         AND account_status = 'DISABLED'`,
      [employeeId]
    );

    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// Update a specific employment record
export const updateEmployment = async (
  employeeId: string,
  employmentId: string,
  data: UpdateEmploymentInput
) => {
  const fields = Object.keys(data) as (keyof UpdateEmploymentInput)[];
  const values = fields.map((field) => data[field]);

  const setClause = fields
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  const query = `
    UPDATE employee_employments
    SET ${setClause},
        updated_at = NOW()
    WHERE employee_id = $${values.length + 1}
      AND id = $${values.length + 2}
    RETURNING *
  `;

  const result = await pool.query(query, [
    ...values,
    employeeId,
    employmentId,
  ]);

  return result.rows[0] ?? null;
};

// Update current employment status
export const updateEmployeeEmploymentStatus = async (
  employeeId: string,
  data: UpdateEmploymentStatusInput
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const employmentQuery = `
      UPDATE employee_employments
      SET
        employment_status = $1,
        resignation_date = CASE
          WHEN $1 = 'RESIGNED' THEN CURRENT_DATE
          WHEN $1 IN ('PROBATION', 'ACTIVE') THEN NULL
          ELSE resignation_date
        END,
        termination_date = CASE
          WHEN $1 = 'TERMINATED' THEN CURRENT_DATE
          WHEN $1 IN ('PROBATION', 'ACTIVE') THEN NULL
          ELSE termination_date
        END,
        updated_at = NOW()
      WHERE id = (
        SELECT id
        FROM employee_employments
        WHERE employee_id = $2
          AND employment_status IN ('PROBATION', 'ACTIVE')
        ORDER BY joining_date DESC, created_at DESC
        LIMIT 1
        FOR UPDATE
      )
      RETURNING *
    `;

    const employmentResult = await client.query(
      employmentQuery,
      [data.employment_status, employeeId]
    );

    const employment = employmentResult.rows[0];

    if (!employment) {
      throw new Error("No current employment record found");
    }

    const accountStatus =
      data.employment_status === "RESIGNED" ||
      data.employment_status === "TERMINATED"
        ? "DISABLED"
        : "ACTIVE";

    await client.query(
      `
        UPDATE users
        SET
          account_status = $1,
          updated_at = NOW()
        WHERE employee_id = $2
      `,
      [accountStatus, employeeId]
    );

    if (accountStatus === "DISABLED") {
      await client.query(
        `
          UPDATE user_sessions
          SET revoked_at = NOW()
          WHERE user_id = (
            SELECT id FROM users WHERE employee_id = $1
          )
            AND revoked_at IS NULL
        `,
        [employeeId]
      );
    }

    await client.query("COMMIT");

    return employment;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// Get all employee addresses
export const findEmployeeAddresses = async (
  employeeId: string
) => {
  const query = `
    SELECT
      id,
      employee_id,
      address_type,
      address_line,
      city,
      district,
      postal_code,
      country,
      created_at,
      updated_at
    FROM employee_addresses
    WHERE employee_id = $1
    ORDER BY address_type ASC
  `;

  const result = await pool.query(query, [employeeId]);

  return result.rows;
};

// Get address by ID
export const findEmployeeAddressById = async (
  employeeId: string,
  addressId: string
) => {
  const query = `
    SELECT *
    FROM employee_addresses
    WHERE employee_id = $1
      AND id = $2
    LIMIT 1
  `;

  const result = await pool.query(query, [
    employeeId,
    addressId,
  ]);

  return result.rows[0] ?? null;
};

// Create address
export const createEmployeeAddress = async (
  employeeId: string,
  data: CreateEmployeeAddressInput
) => {
  const query = `
    INSERT INTO employee_addresses (
      employee_id,
      address_type,
      address_line,
      city,
      district,
      postal_code,
      country
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `;

  const result = await pool.query(query, [
    employeeId,
    data.address_type,
    data.address_line,
    data.city ?? null,
    data.district ?? null,
    data.postal_code ?? null,
    data.country,
  ]);

  return result.rows[0];
};

// Update address
export const updateEmployeeAddress = async (
  employeeId: string,
  addressId: string,
  data: UpdateEmployeeAddressInput
) => {
  const fields = Object.keys(data) as (keyof UpdateEmployeeAddressInput)[];
  const values = fields.map((field) => data[field]);

  const setClause = fields
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  const query = `
    UPDATE employee_addresses
    SET ${setClause},
        updated_at = NOW()
    WHERE employee_id = $${values.length + 1}
      AND id = $${values.length + 2}
    RETURNING *
  `;

  const result = await pool.query(query, [
    ...values,
    employeeId,
    addressId,
  ]);

  return result.rows[0] ?? null;
};

// Delete address
export const deleteEmployeeAddress = async (
  employeeId: string,
  addressId: string
): Promise<boolean> => {
  const query = `
    DELETE FROM employee_addresses
    WHERE employee_id = $1
      AND id = $2
    RETURNING id
  `;

  const result = await pool.query(query, [
    employeeId,
    addressId,
  ]);

  return result.rowCount === 1;
};

export const findEmployeeDocuments = async (employeeId: string) => {
  const result = await pool.query(
    `SELECT *
     FROM employee_documents
     WHERE employee_id = $1
     ORDER BY created_at DESC`,
    [employeeId]
  );

  return result.rows;
};

export const findEmployeeDocumentById = async (
  employeeId: string,
  documentId: string
) => {
  const result = await pool.query(
    `SELECT *
     FROM employee_documents
     WHERE employee_id = $1 AND id = $2
     LIMIT 1`,
    [employeeId, documentId]
  );

  return result.rows[0] ?? null;
};

export const createEmployeeDocument = async (
  employeeId: string,
  data: CreateEmployeeDocumentInput
) => {
  const result = await pool.query(
    `INSERT INTO employee_documents (
       employee_id,
       document_type,
       document_number,
       file_url,
       expiry_date
     )
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      employeeId,
      data.document_type,
      data.document_number ?? null,
      data.file_url,
      data.expiry_date ?? null,
    ]
  );

  return result.rows[0];
};

export const updateEmployeeDocument = async (
  employeeId: string,
  documentId: string,
  data: UpdateEmployeeDocumentInput
) => {
  const fields = Object.keys(data) as (keyof UpdateEmployeeDocumentInput)[];
  const values = fields.map((field) => data[field]);

  const setClause = fields
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  const result = await pool.query(
    `UPDATE employee_documents
     SET ${setClause}, updated_at = NOW()
     WHERE employee_id = $${values.length + 1}
       AND id = $${values.length + 2}
     RETURNING *`,
    [...values, employeeId, documentId]
  );

  return result.rows[0] ?? null;
};

export const deleteEmployeeDocument = async (
  employeeId: string,
  documentId: string
): Promise<boolean> => {
  const result = await pool.query(
    `DELETE FROM employee_documents
     WHERE employee_id = $1 AND id = $2
     RETURNING id`,
    [employeeId, documentId]
  );

  return result.rowCount === 1;
};

export const findEmployeeEducations = async (employeeId: string) => {
  const result = await pool.query(
    `SELECT *
     FROM employee_education
     WHERE employee_id = $1
     ORDER BY passing_year DESC NULLS LAST, created_at DESC`,
    [employeeId]
  );

  return result.rows;
};

export const findEmployeeEducationById = async (
  employeeId: string,
  educationId: string
) => {
  const result = await pool.query(
    `SELECT *
     FROM employee_education
     WHERE employee_id = $1 AND id = $2
     LIMIT 1`,
    [employeeId, educationId]
  );

  return result.rows[0] ?? null;
};

export const createEmployeeEducation = async (
  employeeId: string,
  data: CreateEmployeeEducationInput
) => {
  const result = await pool.query(
    `INSERT INTO employee_education (
       employee_id, degree, institution, subject, passing_year, result
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      employeeId,
      data.degree,
      data.institution,
      data.subject ?? null,
      data.passing_year ?? null,
      data.result ?? null,
    ]
  );

  return result.rows[0];
};

export const updateEmployeeEducation = async (
  employeeId: string,
  educationId: string,
  data: UpdateEmployeeEducationInput
) => {
  const fields = Object.keys(data) as (keyof UpdateEmployeeEducationInput)[];
  const values = fields.map((field) => data[field]);

  const setClause = fields
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  const result = await pool.query(
    `UPDATE employee_education
     SET ${setClause}, updated_at = NOW()
     WHERE employee_id = $${values.length + 1}
       AND id = $${values.length + 2}
     RETURNING *`,
    [...values, employeeId, educationId]
  );

  return result.rows[0] ?? null;
};

export const deleteEmployeeEducation = async (
  employeeId: string,
  educationId: string
): Promise<boolean> => {
  const result = await pool.query(
    `DELETE FROM employee_education
     WHERE employee_id = $1 AND id = $2
     RETURNING id`,
    [employeeId, educationId]
  );

  return result.rowCount === 1;
};

export const findEmployeeExperiences = async (employeeId: string) => {
  const result = await pool.query(
    `SELECT *
     FROM employee_experiences
     WHERE employee_id = $1
     ORDER BY start_date DESC, created_at DESC`,
    [employeeId]
  );

  return result.rows;
};

export const findEmployeeExperienceById = async (
  employeeId: string,
  experienceId: string
) => {
  const result = await pool.query(
    `SELECT *
     FROM employee_experiences
     WHERE employee_id = $1 AND id = $2
     LIMIT 1`,
    [employeeId, experienceId]
  );

  return result.rows[0] ?? null;
};

export const createEmployeeExperience = async (
  employeeId: string,
  data: CreateEmployeeExperienceInput
) => {
  const result = await pool.query(
    `INSERT INTO employee_experiences (
       employee_id,
       company_name,
       designation,
       start_date,
       end_date,
       responsibilities
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      employeeId,
      data.company_name,
      data.designation,
      data.start_date,
      data.end_date ?? null,
      data.responsibilities ?? null,
    ]
  );

  return result.rows[0];
};

export const updateEmployeeExperience = async (
  employeeId: string,
  experienceId: string,
  data: UpdateEmployeeExperienceInput
) => {
  const fields = Object.keys(data) as (keyof UpdateEmployeeExperienceInput)[];
  const values = fields.map((field) => data[field]);

  const setClause = fields
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  const result = await pool.query(
    `UPDATE employee_experiences
     SET ${setClause}, updated_at = NOW()
     WHERE employee_id = $${values.length + 1}
       AND id = $${values.length + 2}
     RETURNING *`,
    [...values, employeeId, experienceId]
  );

  return result.rows[0] ?? null;
};

export const deleteEmployeeExperience = async (
  employeeId: string,
  experienceId: string
): Promise<boolean> => {
  const result = await pool.query(
    `DELETE FROM employee_experiences
     WHERE employee_id = $1 AND id = $2
     RETURNING id`,
    [employeeId, experienceId]
  );

  return result.rowCount === 1;
};
