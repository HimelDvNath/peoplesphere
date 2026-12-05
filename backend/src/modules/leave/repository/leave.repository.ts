
import { pool } from "../../../config/database.js";

import type {
  AllocateLeaveBalanceInput,
  CreateLeaveApplicationInput,
  CreateLeaveTypeInput,
  LeaveApplicationFilters,
  LeaveApplicationStatus,
  LeaveBalance,
  LeaveTransaction,
  LeaveType,
  UpdateLeaveTypeInput,
} from "../types/leave.types.js";

import type {
  EmployeeAccessContext,
} from "../../../global/authorization/employee-access.js";

const activeEmploymentStatuses = ["PROBATION", "ACTIVE"];

export const findLeaveTypes = async (): Promise<LeaveType[]> => {
  const result = await pool.query<LeaveType>(
    `SELECT *
     FROM leave_types
     ORDER BY name ASC`
  );

  return result.rows;
};

export const findActiveLeaveTypes = async (): Promise<LeaveType[]> => {
  const result = await pool.query<LeaveType>(
    `SELECT *
     FROM leave_types
     WHERE is_active = TRUE
     ORDER BY name ASC`
  );

  return result.rows;
};

export const findLeaveTypeById = async (
  id: string
): Promise<LeaveType | null> => {
  const result = await pool.query<LeaveType>(
    `SELECT *
     FROM leave_types
     WHERE id = $1`,
    [id]
  );

  return result.rows[0] ?? null;
};

export const createLeaveType = async (
  data: CreateLeaveTypeInput
): Promise<LeaveType> => {
  const result = await pool.query<LeaveType>(
    `INSERT INTO leave_types (
       name,
       code,
       description,
       annual_quota,
       max_consecutive_days,
       is_paid
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      data.name,
      data.code,
      data.description ?? null,
      data.annual_quota,
      data.max_consecutive_days ?? null,
      data.is_paid,
    ]
  );

  return result.rows[0]!;
};

export const updateLeaveType = async (
  id: string,
  data: UpdateLeaveTypeInput
): Promise<LeaveType | null> => {
  const result = await pool.query<LeaveType>(
    `UPDATE leave_types
     SET
       name = COALESCE($2, name),
       description = CASE
         WHEN $3::boolean THEN $4::text
         ELSE description
       END,
       annual_quota = COALESCE($5, annual_quota),
       max_consecutive_days = CASE
         WHEN $6::boolean THEN $7::numeric
         ELSE max_consecutive_days
       END,
       is_paid = COALESCE($8, is_paid),
       is_active = COALESCE($9, is_active)
     WHERE id = $1
     RETURNING *`,
    [
      id,
      data.name ?? null,
      data.description !== undefined,
      data.description ?? null,
      data.annual_quota ?? null,
      data.max_consecutive_days !== undefined,
      data.max_consecutive_days ?? null,
      data.is_paid ?? null,
      data.is_active ?? null,
    ]
  );

  return result.rows[0] ?? null;
};


// =========================================================
// Leave balances
// =========================================================

export const findEmployeeLeaveBalances = async (
  employeeId: string,
  year: number
): Promise<LeaveBalance[]> => {
  const result = await pool.query<LeaveBalance>(
    `SELECT
       lb.id,
       lb.employee_id,
       lb.leave_type_id,
       lt.name AS leave_type_name,
       lt.code AS leave_type_code,
       lb.leave_year,
       lb.allocated_days::text,
       lb.used_days::text,

       COALESCE(pending.pending_days, 0)::text
         AS pending_days,

       (
         lb.allocated_days
         - lb.used_days
         - COALESCE(pending.pending_days, 0)
       )::text AS available_days

     FROM leave_balances lb

     INNER JOIN leave_types lt
       ON lt.id = lb.leave_type_id

     LEFT JOIN LATERAL (
       SELECT COALESCE(SUM(la.total_days), 0) AS pending_days
       FROM leave_applications la
       WHERE la.employee_id = lb.employee_id
         AND la.leave_type_id = lb.leave_type_id
         AND EXTRACT(YEAR FROM la.start_date)::integer = lb.leave_year
         AND la.status = 'PENDING'
     ) pending ON TRUE

     WHERE lb.employee_id = $1
       AND lb.leave_year = $2

     ORDER BY lt.name ASC`,
    [employeeId, year]
  );

  return result.rows;
};

export const findLeaveBalanceTransactions = async (
  employeeId: string,
  year: number
): Promise<LeaveTransaction[]> => {
  const result = await pool.query<LeaveTransaction>(
    `SELECT
       lbt.id,
       lbt.leave_balance_id,
       lbt.leave_application_id,
       lbt.transaction_type,
       lbt.days::text,
       lbt.description,
       lbt.performed_by_user_id,
       lbt.created_at

     FROM leave_balance_transactions lbt

     INNER JOIN leave_balances lb
       ON lb.id = lbt.leave_balance_id

     WHERE lb.employee_id = $1
       AND lb.leave_year = $2

     ORDER BY lbt.created_at DESC`,
    [employeeId, year]
  );

  return result.rows;
};


// =========================================================
// Leave balance allocation
// =========================================================

export const allocateLeaveBalance = async (
  data: AllocateLeaveBalanceInput,
  performedByUserId: string
): Promise<LeaveBalance> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const employeeResult = await client.query(
      `SELECT id
       FROM employees
       WHERE id = $1
       FOR UPDATE`,
      [data.employee_id]
    );

    if (!employeeResult.rows[0]) {
      throw new Error("EMPLOYEE_NOT_FOUND");
    }

    const typeResult = await client.query(
      `SELECT id
       FROM leave_types
       WHERE id = $1
         AND is_active = TRUE
       FOR UPDATE`,
      [data.leave_type_id]
    );

    if (!typeResult.rows[0]) {
      throw new Error("LEAVE_TYPE_NOT_FOUND");
    }

    const balanceResult = await client.query<{
      id: string;
      allocated_days: string;
      used_days: string;
    }>(
      `INSERT INTO leave_balances (
         employee_id,
         leave_type_id,
         leave_year,
         allocated_days
       )
       VALUES ($1, $2, $3, $4)

       ON CONFLICT (
         employee_id,
         leave_type_id,
         leave_year
       )
       DO UPDATE SET
         allocated_days =
           leave_balances.allocated_days + EXCLUDED.allocated_days

       RETURNING id, allocated_days::text, used_days::text`,
      [
        data.employee_id,
        data.leave_type_id,
        data.leave_year,
        data.days,
      ]
    );

    const balance = balanceResult.rows[0];

    if (!balance) {
      throw new Error("BALANCE_ALLOCATION_FAILED");
    }

    await client.query(
      `INSERT INTO leave_balance_transactions (
         leave_balance_id,
         transaction_type,
         days,
         description,
         performed_by_user_id
       )
       VALUES ($1, 'ALLOCATION', $2, $3, $4)`,
      [
        balance.id,
        data.days,
        data.description ?? "Leave balance allocation",
        performedByUserId,
      ]
    );

    const pendingResult = await client.query<{ pending_days: string }>(
      `SELECT COALESCE(SUM(total_days), 0)::text AS pending_days
       FROM leave_applications
       WHERE employee_id = $1
         AND leave_type_id = $2
         AND EXTRACT(YEAR FROM start_date)::integer = $3
         AND status = 'PENDING'`,
      [data.employee_id, data.leave_type_id, data.leave_year]
    );

    await client.query("COMMIT");

    return {
      id: balance.id,
      employee_id: data.employee_id,
      leave_type_id: data.leave_type_id,
      leave_type_name: "",
      leave_type_code: "",
      leave_year: data.leave_year,
      allocated_days: balance.allocated_days,
      used_days: balance.used_days,
      pending_days: pendingResult.rows[0]?.pending_days ?? "0",
      available_days: String(
        Number(balance.allocated_days) -
        Number(balance.used_days) -
        Number(pendingResult.rows[0]?.pending_days ?? 0)
      ),
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};


// =========================================================
// Leave application creation
// =========================================================

export const createLeaveApplication = async (
  employeeId: string,
  userId: string,
  data: CreateLeaveApplicationInput,
  totalDays: number
): Promise<unknown> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const employeeResult = await client.query(
      `SELECT id
       FROM employees
       WHERE id = $1
       FOR UPDATE`,
      [employeeId]
    );

    if (!employeeResult.rows[0]) {
      throw new Error("EMPLOYEE_NOT_FOUND");
    }

    const employmentResult = await client.query(
      `SELECT id
       FROM employee_employments
       WHERE employee_id = $1
         AND employment_status = ANY($2::text[])
       ORDER BY joining_date DESC
       LIMIT 1`,
      [employeeId, activeEmploymentStatuses]
    );

    if (!employmentResult.rows[0]) {
      throw new Error("NO_ACTIVE_EMPLOYMENT");
    }

    const typeResult = await client.query<{
      id: string;
      max_consecutive_days: string | null;
    }>(
      `SELECT id, max_consecutive_days::text
       FROM leave_types
       WHERE id = $1
         AND is_active = TRUE`,
      [data.leave_type_id]
    );

    const leaveType = typeResult.rows[0];

    if (!leaveType) {
      throw new Error("LEAVE_TYPE_NOT_FOUND");
    }

    if (
      leaveType.max_consecutive_days !== null &&
      totalDays > Number(leaveType.max_consecutive_days)
    ) {
      throw new Error("MAX_CONSECUTIVE_DAYS_EXCEEDED");
    }

    const startYear = Number(data.start_date.slice(0, 4));
    const endYear = Number(data.end_date.slice(0, 4));

    if (startYear !== endYear) {
      throw new Error("CROSS_YEAR_LEAVE_NOT_ALLOWED");
    }

    const balanceResult = await client.query<{
      id: string;
      allocated_days: string;
      used_days: string;
    }>(
      `SELECT id, allocated_days::text, used_days::text
       FROM leave_balances
       WHERE employee_id = $1
         AND leave_type_id = $2
         AND leave_year = $3
       FOR UPDATE`,
      [employeeId, data.leave_type_id, startYear]
    );

    const balance = balanceResult.rows[0];

    if (!balance) {
      throw new Error("LEAVE_BALANCE_NOT_ALLOCATED");
    }

    const overlapResult = await client.query(
      `SELECT id
       FROM leave_applications
       WHERE employee_id = $1
         AND status IN ('PENDING', 'APPROVED')
         AND start_date <= $3::date
         AND end_date >= $2::date
       LIMIT 1`,
      [employeeId, data.start_date, data.end_date]
    );

    if (overlapResult.rows[0]) {
      throw new Error("LEAVE_DATE_OVERLAP");
    }

    const pendingResult = await client.query<{ pending_days: string }>(
      `SELECT COALESCE(SUM(total_days), 0)::text AS pending_days
       FROM leave_applications
       WHERE employee_id = $1
         AND leave_type_id = $2
         AND EXTRACT(YEAR FROM start_date)::integer = $3
         AND status = 'PENDING'`,
      [employeeId, data.leave_type_id, startYear]
    );

    const pendingDays = Number(
      pendingResult.rows[0]?.pending_days ?? 0
    );

    const availableDays =
      Number(balance.allocated_days) -
      Number(balance.used_days) -
      pendingDays;

    if (totalDays > availableDays) {
      throw new Error("INSUFFICIENT_LEAVE_BALANCE");
    }

    const applicationResult = await client.query(
      `INSERT INTO leave_applications (
         employee_id,
         leave_type_id,
         start_date,
         end_date,
         total_days,
         reason,
         applied_by_user_id
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        employeeId,
        data.leave_type_id,
        data.start_date,
        data.end_date,
        totalDays,
        data.reason,
        userId,
      ]
    );

    await client.query("COMMIT");

    return applicationResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};


// =========================================================
// Leave application list
// =========================================================

export const findLeaveApplications = async (
  limit: number,
  offset: number,
  filters: LeaveApplicationFilters,
  access: EmployeeAccessContext
) => {
  const values: unknown[] = [];
  const conditions: string[] = [];

  const addCondition = (condition: string, value: unknown) => {
    values.push(value);
    conditions.push(condition.replace("?", `$${values.length}`));
  };

  if (access.scope === "SELF") {
    addCondition("la.employee_id = ?", access.employeeId);
  } else if (access.scope === "TEAM") {
    values.push(access.employeeId);
    conditions.push(
      `EXISTS (
         SELECT 1
         FROM employee_employments ee
         WHERE ee.employee_id = la.employee_id
           AND ee.reporting_manager_id = $${values.length}
           AND ee.employment_status = ANY(ARRAY['PROBATION', 'ACTIVE']::text[])
       )`
    );
  }

  if (filters.employee_id) {
    addCondition("la.employee_id = ?", filters.employee_id);
  }

  if (filters.leave_type_id) {
    addCondition("la.leave_type_id = ?", filters.leave_type_id);
  }

  if (filters.status) {
    addCondition("la.status = ?", filters.status);
  }

  if (filters.from) {
    addCondition("la.end_date >= ?::date", filters.from);
  }

  if (filters.to) {
    addCondition("la.start_date <= ?::date", filters.to);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const countResult = await pool.query<{ total: string }>(
    `SELECT COUNT(*)::text AS total
     FROM leave_applications la
     ${whereClause}`,
    values
  );

  const listValues = [...values, limit, offset];

  const result = await pool.query(
    `SELECT
       la.*,
       e.employee_code,
       CONCAT_WS(' ', e.first_name, e.last_name) AS employee_name,
       lt.name AS leave_type_name,
       lt.code AS leave_type_code

     FROM leave_applications la

     INNER JOIN employees e
       ON e.id = la.employee_id

     INNER JOIN leave_types lt
       ON lt.id = la.leave_type_id

     ${whereClause}

     ORDER BY la.created_at DESC

     LIMIT $${listValues.length - 1}
     OFFSET $${listValues.length}`,
    listValues
  );

  return {
    data: result.rows,
    pagination: {
      total: Number(countResult.rows[0]?.total ?? 0),
      page: Math.floor(offset / limit) + 1,
      limit,
      total_pages: Math.ceil(
        Number(countResult.rows[0]?.total ?? 0) / limit
      ),
    },
  };
};

export const findLeaveApplicationById = async (
  id: string,
  access: EmployeeAccessContext
) => {
  const values: unknown[] = [id];
  let scopeCondition = "";

  if (access.scope === "SELF") {
    values.push(access.employeeId);
    scopeCondition = `AND la.employee_id = $${values.length}`;
  } else if (access.scope === "TEAM") {
    values.push(access.employeeId);
    scopeCondition = `
      AND EXISTS (
        SELECT 1
        FROM employee_employments ee
        WHERE ee.employee_id = la.employee_id
          AND ee.reporting_manager_id = $${values.length}
          AND ee.employment_status = ANY(ARRAY['PROBATION', 'ACTIVE']::text[])
      )
    `;
  }

  const result = await pool.query(
    `SELECT
       la.*,
       e.employee_code,
       CONCAT_WS(' ', e.first_name, e.last_name) AS employee_name,
       lt.name AS leave_type_name,
       lt.code AS leave_type_code

     FROM leave_applications la

     INNER JOIN employees e
       ON e.id = la.employee_id

     INNER JOIN leave_types lt
       ON lt.id = la.leave_type_id

     WHERE la.id = $1
       ${scopeCondition}`,
    values
  );

  return result.rows[0] ?? null;
};


// =========================================================
// Approve application
// =========================================================

export const approveLeaveApplication = async (
  applicationId: string,
  reviewerUserId: string
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const applicationResult = await client.query<{
      id: string;
      employee_id: string;
      leave_type_id: string;
      start_date: string;
      total_days: string;
      status: LeaveApplicationStatus;
    }>(
      `SELECT
         id,
         employee_id,
         leave_type_id,
         start_date,
         total_days::text,
         status
       FROM leave_applications
       WHERE id = $1
       FOR UPDATE`,
      [applicationId]
    );

    const application = applicationResult.rows[0];

    if (!application) {
      throw new Error("LEAVE_APPLICATION_NOT_FOUND");
    }

    if (application.status !== "PENDING") {
      throw new Error("LEAVE_APPLICATION_NOT_PENDING");
    }

    const year = Number(String(application.start_date).slice(0, 4));

    const balanceResult = await client.query<{
      id: string;
      allocated_days: string;
      used_days: string;
    }>(
      `SELECT id, allocated_days::text, used_days::text
       FROM leave_balances
       WHERE employee_id = $1
         AND leave_type_id = $2
         AND leave_year = $3
       FOR UPDATE`,
      [
        application.employee_id,
        application.leave_type_id,
        year,
      ]
    );

    const balance = balanceResult.rows[0];

    if (!balance) {
      throw new Error("LEAVE_BALANCE_NOT_ALLOCATED");
    }

    const days = Number(application.total_days);

    if (
      Number(balance.used_days) + days >
      Number(balance.allocated_days)
    ) {
      throw new Error("INSUFFICIENT_LEAVE_BALANCE");
    }

    const updateResult = await client.query(
      `UPDATE leave_applications
       SET
         status = 'APPROVED',
         reviewed_by_user_id = $2,
         reviewed_at = clock_timestamp(),
         rejection_reason = NULL
       WHERE id = $1
       RETURNING *`,
      [applicationId, reviewerUserId]
    );

    await client.query(
      `UPDATE leave_balances
       SET used_days = used_days + $2
       WHERE id = $1`,
      [balance.id, days]
    );

    await client.query(
      `INSERT INTO leave_balance_transactions (
         leave_balance_id,
         leave_application_id,
         transaction_type,
         days,
         description,
         performed_by_user_id
       )
       VALUES ($1, $2, 'DEDUCTION', $3, $4, $5)`,
      [
        balance.id,
        applicationId,
        days,
        "Leave application approved",
        reviewerUserId,
      ]
    );

    await client.query("COMMIT");

    return updateResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};


// =========================================================
// Reject application
// =========================================================

export const rejectLeaveApplication = async (
  applicationId: string,
  reviewerUserId: string,
  rejectionReason: string
) => {
  const result = await pool.query(
    `UPDATE leave_applications
     SET
       status = 'REJECTED',
       reviewed_by_user_id = $2,
       reviewed_at = clock_timestamp(),
       rejection_reason = $3
     WHERE id = $1
       AND status = 'PENDING'
     RETURNING *`,
    [applicationId, reviewerUserId, rejectionReason]
  );

  if (!result.rows[0]) {
    const existing = await pool.query(
      `SELECT id
       FROM leave_applications
       WHERE id = $1`,
      [applicationId]
    );

    if (!existing.rows[0]) {
      throw new Error("LEAVE_APPLICATION_NOT_FOUND");
    }

    throw new Error("LEAVE_APPLICATION_NOT_PENDING");
  }

  return result.rows[0];
};


// =========================================================
// Cancel pending application
// =========================================================

export const cancelLeaveApplication = async (
  applicationId: string,
  employeeId: string
) => {
  const result = await pool.query(
    `UPDATE leave_applications
     SET status = 'CANCELLED'
     WHERE id = $1
       AND employee_id = $2
       AND status = 'PENDING'
     RETURNING *`,
    [applicationId, employeeId]
  );

  if (result.rows[0]) {
    return result.rows[0];
  }

  const existing = await pool.query(
    `SELECT id
     FROM leave_applications
     WHERE id = $1
       AND employee_id = $2`,
    [applicationId, employeeId]
  );

  if (!existing.rows[0]) {
    throw new Error("LEAVE_APPLICATION_NOT_FOUND");
  }

  throw new Error("ONLY_PENDING_APPLICATION_CAN_BE_CANCELLED");
};

// Cancel an approved application and reverse its deduction atomically.
export const cancelApprovedLeaveApplication = async (
  applicationId: string,
  performedByUserId: string
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const applicationResult = await client.query<{
      id: string;
      employee_id: string;
      leave_type_id: string;
      start_date: string;
      total_days: string;
      status: LeaveApplicationStatus;
    }>(
      `SELECT id, employee_id, leave_type_id, start_date, total_days::text, status
       FROM leave_applications
       WHERE id = $1
       FOR UPDATE`,
      [applicationId]
    );

    const application = applicationResult.rows[0];
    if (!application) throw new Error("LEAVE_APPLICATION_NOT_FOUND");
    if (application.status !== "APPROVED") {
      throw new Error("ONLY_APPROVED_APPLICATION_CAN_BE_CANCELLED");
    }

    const year = Number(String(application.start_date).slice(0, 4));
    const balanceResult = await client.query<{
      id: string;
      used_days: string;
    }>(
      `SELECT id, used_days::text
       FROM leave_balances
       WHERE employee_id = $1 AND leave_type_id = $2 AND leave_year = $3
       FOR UPDATE`,
      [application.employee_id, application.leave_type_id, year]
    );

    const balance = balanceResult.rows[0];
    if (!balance) throw new Error("LEAVE_BALANCE_NOT_ALLOCATED");

    const days = Number(application.total_days);
    if (Number(balance.used_days) < days) {
      throw new Error("LEAVE_BALANCE_REVERSAL_WOULD_BE_NEGATIVE");
    }

    await client.query(
      `UPDATE leave_applications
       SET status = 'CANCELLED', cancelled_by_user_id = $2,
           cancelled_at = clock_timestamp()
       WHERE id = $1`,
      [applicationId, performedByUserId]
    );

    await client.query(
      `UPDATE leave_balances
       SET used_days = used_days - $2
       WHERE id = $1`,
      [balance.id, days]
    );

    await client.query(
      `INSERT INTO leave_balance_transactions (
         leave_balance_id, leave_application_id, transaction_type, days,
         description, performed_by_user_id
       ) VALUES ($1, $2, 'REVERSAL', $3, $4, $5)`,
      [
        balance.id,
        applicationId,
        days,
        "Approved leave cancellation reversal",
        performedByUserId,
      ]
    );

    await client.query("COMMIT");
    return { ...application, status: "CANCELLED" as const };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
