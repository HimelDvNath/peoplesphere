
import type { RequestHandler } from "express";

import { pool } from "../../config/database.js";
import {
  canManageEmployeeRecords,
  getEmployeeAccessContext,
} from "../authorization/employee-access.js";

async function checkEmployeeAccess(
  employeeId: string,
  userEmployeeId: string,
  scope: "ALL" | "TEAM" | "SELF",
): Promise<boolean> {
  if (scope === "ALL") {
    return true;
  }

  if (scope === "SELF") {
    return employeeId === userEmployeeId;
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
    [employeeId, userEmployeeId],
  );

  return result.rows[0]?.allowed === true;
}

export const requireEmployeeRecordAccess: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    if (!req.auth) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const employeeId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!employeeId) {
      res.status(400).json({
        success: false,
        message: "Employee ID is required",
      });
      return;
    }

    const access = getEmployeeAccessContext(req.auth);

    const allowed = await checkEmployeeAccess(
      employeeId,
      access.employeeId,
      access.scope,
    );

    if (!allowed) {
      res.status(403).json({
        success: false,
        message: "You cannot access this employee record",
      });
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
};

export const requireEmployeeCodeAccess: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    if (!req.auth) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const employeeCode = Array.isArray(req.params.employeeCode)
      ? req.params.employeeCode[0]
      : req.params.employeeCode;

    if (!employeeCode) {
      res.status(400).json({
        success: false,
        message: "Employee code is required",
      });
      return;
    }

    const employeeResult = await pool.query<{ id: string }>(
      `
        SELECT id
        FROM employees
        WHERE employee_code = $1
      `,
      [employeeCode],
    );

    const employee = employeeResult.rows[0];

    if (!employee) {
      res.status(404).json({
        success: false,
        message: "Employee not found",
      });
      return;
    }

    const access = getEmployeeAccessContext(req.auth);

    const allowed = await checkEmployeeAccess(
      employee.id,
      access.employeeId,
      access.scope,
    );

    if (!allowed) {
      res.status(403).json({
        success: false,
        message: "You cannot access this employee record",
      });
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
};

export const requireEmployeeWriteAccess: RequestHandler = (
  req,
  res,
  next,
) => {
  if (!req.auth) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
    });
    return;
  }

  if (!canManageEmployeeRecords(req.auth)) {
    res.status(403).json({
      success: false,
      message: "You do not have permission to modify employee records",
    });
    return;
  }

  next();
};
