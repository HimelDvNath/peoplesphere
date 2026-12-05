
import { pool } from "../../../config/database.js";

import type {
  CreatePayrollRunInput,
  CreateSalaryAssignmentInput,
  CreateSalaryComponentInput,
  CreateSalaryStructureInput,
  PayrollItemDetails,
  PayrollSetting,
  PayrollRun,
  SalaryAssignment,
  SalaryComponent,
  SalaryStructure,
  SalaryStructureComponentInput,
  UpdatePayrollSettingInput,
} from "../types/payroll.types.js";

export const findSalaryComponents = async (): Promise<SalaryComponent[]> => {
  const result = await pool.query<SalaryComponent>(
    `SELECT *
     FROM salary_components
     ORDER BY component_type, name`
  );

  return result.rows;
};

export const createSalaryComponent = async (
  data: CreateSalaryComponentInput
): Promise<SalaryComponent> => {
  const result = await pool.query<SalaryComponent>(
    `INSERT INTO salary_components (
       name, code, component_type, calculation_type,
       description, is_taxable
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      data.name,
      data.code,
      data.component_type,
      data.calculation_type,
      data.description ?? null,
      data.is_taxable,
    ]
  );

  return result.rows[0]!;
};

export const findSalaryStructures = async (): Promise<SalaryStructure[]> => {
  const result = await pool.query<SalaryStructure>(
    `SELECT *
     FROM salary_structures
     ORDER BY name`
  );

  return result.rows;
};

export const createSalaryStructure = async (
  data: CreateSalaryStructureInput
): Promise<SalaryStructure> => {
  const result = await pool.query<SalaryStructure>(
    `INSERT INTO salary_structures (name, description, currency)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [
      data.name,
      data.description ?? null,
      data.currency.toUpperCase(),
    ]
  );

  return result.rows[0]!;
};

export const replaceSalaryStructureComponents = async (
  structureId: string,
  components: SalaryStructureComponentInput[]
): Promise<void> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const structure = await client.query(
      `SELECT id
       FROM salary_structures
       WHERE id = $1
         AND is_active = TRUE
       FOR UPDATE`,
      [structureId]
    );

    if (!structure.rows[0]) {
      throw new Error("SALARY_STRUCTURE_NOT_FOUND");
    }

    for (const item of components) {
      const component = await client.query<{
        id: string;
        calculation_type: string;
      }>(
        `SELECT id, calculation_type
         FROM salary_components
         WHERE id = $1
           AND is_active = TRUE`,
        [item.salary_component_id]
      );

      const found = component.rows[0];

      if (!found) {
        throw new Error("SALARY_COMPONENT_NOT_FOUND");
      }

      if (
        (found.calculation_type === "FIXED" && item.amount === undefined) ||
        (found.calculation_type === "PERCENTAGE" &&
          (item.percentage === undefined ||
            item.percentage_base === undefined))
      ) {
        throw new Error("SALARY_COMPONENT_VALUE_MISMATCH");
      }
    }

    await client.query(
      `DELETE FROM salary_structure_components
       WHERE salary_structure_id = $1`,
      [structureId]
    );

    for (const item of components) {
      await client.query(
        `INSERT INTO salary_structure_components (
           salary_structure_id,
           salary_component_id,
           amount,
           percentage,
           percentage_base
         )
         VALUES ($1, $2, $3, $4, $5)`,
        [
          structureId,
          item.salary_component_id,
          item.amount ?? null,
          item.percentage ?? null,
          item.percentage_base ?? null,
        ]
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const findSalaryStructureComponents = async (
  structureId: string
) => {
  const result = await pool.query(
    `SELECT
       ssc.id,
       ssc.salary_component_id,
       sc.name,
       sc.code,
       sc.component_type,
       sc.calculation_type,
       ssc.amount::text,
       ssc.percentage::text,
       ssc.percentage_base
     FROM salary_structure_components ssc
     INNER JOIN salary_components sc
       ON sc.id = ssc.salary_component_id
     WHERE ssc.salary_structure_id = $1
     ORDER BY sc.component_type, sc.name`,
    [structureId]
  );

  return result.rows;
};


// =========================================================
// Employee salary assignments
// =========================================================

export const createSalaryAssignment = async (
  data: CreateSalaryAssignmentInput,
  userId: string
): Promise<SalaryAssignment> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const employee = await client.query(
      `SELECT id
       FROM employees
       WHERE id = $1
       FOR UPDATE`,
      [data.employee_id]
    );

    if (!employee.rows[0]) {
      throw new Error("EMPLOYEE_NOT_FOUND");
    }

    const employment = await client.query(
      `SELECT id
       FROM employee_employments
       WHERE employee_id = $1
         AND status IN ('PROBATION', 'ACTIVE')
         AND start_date <= $2::date
       ORDER BY start_date DESC
       LIMIT 1`,
      [data.employee_id, data.effective_from]
    );

    if (!employment.rows[0]) {
      throw new Error("NO_ACTIVE_EMPLOYMENT");
    }

    const structure = await client.query(
      `SELECT id
       FROM salary_structures
       WHERE id = $1
         AND is_active = TRUE`,
      [data.salary_structure_id]
    );

    if (!structure.rows[0]) {
      throw new Error("SALARY_STRUCTURE_NOT_FOUND");
    }

    const current = await client.query<{
      id: string;
      effective_from: string;
    }>(
      `SELECT id, effective_from::text
       FROM employee_salary_assignments
       WHERE employee_id = $1
         AND status = 'ACTIVE'
         AND effective_to IS NULL
       FOR UPDATE`,
      [data.employee_id]
    );

    const previous = current.rows[0];

    if (
      previous &&
      data.effective_from <= previous.effective_from
    ) {
      throw new Error("SALARY_EFFECTIVE_DATE_MUST_BE_LATER");
    }

    if (previous) {
      await client.query(
        `UPDATE employee_salary_assignments
         SET
           effective_to = ($2::date - INTERVAL '1 day')::date,
           status = 'INACTIVE'
         WHERE id = $1`,
        [previous.id, data.effective_from]
      );
    }

    const result = await client.query<SalaryAssignment>(
      `INSERT INTO employee_salary_assignments (
         employee_id,
         salary_structure_id,
         base_salary,
         effective_from,
         notes,
         created_by_user_id
       )
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        data.employee_id,
        data.salary_structure_id,
        data.base_salary,
        data.effective_from,
        data.notes ?? null,
        userId,
      ]
    );

    await client.query("COMMIT");

    return result.rows[0]!;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const findEmployeeSalaryAssignments = async (
  employeeId: string
): Promise<SalaryAssignment[]> => {
  const result = await pool.query<SalaryAssignment>(
    `SELECT *
     FROM employee_salary_assignments
     WHERE employee_id = $1
     ORDER BY effective_from DESC, created_at DESC`,
    [employeeId]
  );

  return result.rows;
};


// =========================================================
// Payroll settings
// =========================================================

export const findPayrollSetting = async (): Promise<PayrollSetting | null> => {
  const result = await pool.query<PayrollSetting>(
    `SELECT *
     FROM payroll_settings
     WHERE is_active = TRUE
     LIMIT 1`
  );

  return result.rows[0] ?? null;
};

export const updatePayrollSetting = async (
  data: UpdatePayrollSettingInput,
  userId: string
): Promise<PayrollSetting> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `UPDATE payroll_settings
       SET is_active = FALSE
       WHERE is_active = TRUE`
    );

    const result = await client.query<PayrollSetting>(
      `INSERT INTO payroll_settings (
         frequency,
         custom_period_days,
         effective_from,
         is_active,
         updated_by_user_id
       )
       VALUES ($1, $2, $3, TRUE, $4)
       RETURNING *`,
      [
        data.frequency,
        data.frequency === "CUSTOM"
          ? data.custom_period_days ?? null
          : null,
        data.effective_from,
        userId,
      ]
    );

    await client.query("COMMIT");

    return result.rows[0]!;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};


// =========================================================
// Payroll runs
// =========================================================

export const createPayrollRun = async (
  data: CreatePayrollRunInput,
  userId: string
): Promise<PayrollRun> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const settingResult = await client.query<PayrollSetting>(
      `SELECT *
       FROM payroll_settings
       WHERE is_active = TRUE
       FOR SHARE`
    );

    const setting = settingResult.rows[0];

    if (!setting) {
      throw new Error("PAYROLL_SETTING_NOT_CONFIGURED");
    }

    if (data.period_start < setting.effective_from) {
      throw new Error("PAYROLL_PERIOD_BEFORE_SETTING");
    }

    const days = await client.query<{ period_days: number }>(
      `SELECT ($2::date - $1::date + 1)::integer AS period_days`,
      [data.period_start, data.period_end]
    );

    const periodDays = days.rows[0]?.period_days ?? 0;

    if (
      (setting.frequency === "MONTHLY" &&
        (
          data.period_start.slice(0, 7) !== data.period_end.slice(0, 7) ||
          data.period_start.slice(8, 10) !== "01"
        )) ||
      (setting.frequency === "WEEKLY" && periodDays !== 7) ||
      (setting.frequency === "CUSTOM" &&
        periodDays !== setting.custom_period_days)
    ) {
      throw new Error("PAYROLL_PERIOD_DOES_NOT_MATCH_FREQUENCY");
    }

    const overlap = await client.query(
      `SELECT id
       FROM payroll_runs
       WHERE status <> 'CANCELLED'
         AND period_start <= $2::date
         AND period_end >= $1::date
       LIMIT 1`,
      [data.period_start, data.period_end]
    );

    if (overlap.rows[0]) {
      throw new Error("PAYROLL_PERIOD_ALREADY_EXISTS");
    }

    const runResult = await client.query<PayrollRun>(
      `INSERT INTO payroll_runs (
         period_start,
         period_end,
         pay_date,
         frequency,
         created_by_user_id
       )
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        data.period_start,
        data.period_end,
        data.pay_date,
        setting.frequency,
        userId,
      ]
    );

    const run = runResult.rows[0];

    if (!run) {
      throw new Error("PAYROLL_RUN_CREATION_FAILED");
    }

    const assignmentsResult = await client.query<{
      assignment_id: string;
      employee_id: string;
      employee_code: string;
      employee_name: string;
      base_salary: string;
      structure_id: string;
      structure_name: string;
      currency: string;
    }>(
      `SELECT
         esa.id AS assignment_id,
         e.id AS employee_id,
         e.employee_code,
         CONCAT_WS(' ', e.first_name, e.last_name) AS employee_name,
         esa.base_salary::text,
         ss.id AS structure_id,
         ss.name AS structure_name,
         ss.currency

       FROM employee_salary_assignments esa

       INNER JOIN employees e
         ON e.id = esa.employee_id

       INNER JOIN salary_structures ss
         ON ss.id = esa.salary_structure_id

       WHERE esa.effective_from <= $2::date
         AND (
           esa.effective_to IS NULL
           OR esa.effective_to >= $1::date
         )
         AND EXISTS (
           SELECT 1
           FROM employee_employments ee
           WHERE ee.employee_id = e.id
             AND ee.status IN ('PROBATION', 'ACTIVE')
             AND ee.start_date <= $2::date
             AND (
               ee.end_date IS NULL
               OR ee.end_date >= $1::date
             )
         )
         AND ss.is_active = TRUE

       ORDER BY e.employee_code`,
      [data.period_start, data.period_end]
    );

    if (assignmentsResult.rows.length === 0) {
      throw new Error("NO_ELIGIBLE_EMPLOYEES_FOR_PAYROLL");
    }

    const periodFactor = periodDays * 12 / 365;

    let totalEarnings = 0;
    let totalDeductions = 0;
    let totalNet = 0;

    for (const assignment of assignmentsResult.rows) {
      const baseSalary = Number(assignment.base_salary);
      const proratedBase = baseSalary * periodFactor;

      const componentResult = await client.query<{
        name: string;
        code: string;
        component_type: "EARNING" | "DEDUCTION";
        calculation_type: "FIXED" | "PERCENTAGE";
        amount: string | null;
        percentage: string | null;
        percentage_base: "BASIC" | "GROSS" | null;
      }>(
        `SELECT
           sc.name,
           sc.code,
           sc.component_type,
           sc.calculation_type,
           ssc.amount::text,
           ssc.percentage::text,
           ssc.percentage_base
         FROM salary_structure_components ssc
         INNER JOIN salary_components sc
           ON sc.id = ssc.salary_component_id
         WHERE ssc.salary_structure_id = $1
           AND sc.is_active = TRUE
         ORDER BY
           CASE WHEN sc.component_type = 'EARNING' THEN 0 ELSE 1 END,
           sc.name`,
        [assignment.structure_id]
      );

      const components = componentResult.rows;

      const earnings = components.filter(
        (component) => component.component_type === "EARNING"
      );

      const deductions = components.filter(
        (component) => component.component_type === "DEDUCTION"
      );

      let earningsTotal = 0;
      let deductionsTotal = 0;

      const calculatedComponents: Array<{
        name: string;
        code: string;
        component_type: "EARNING" | "DEDUCTION";
        calculation_type: "FIXED" | "PERCENTAGE";
        calculation_value: number;
        calculated_amount: number;
      }> = [];

      for (const component of earnings) {
        const value = component.calculation_type === "FIXED"
          ? Number(component.amount ?? 0)
          : Number(component.percentage ?? 0);

        const amount = component.calculation_type === "FIXED"
          ? value * periodFactor
          : (
            component.percentage_base === "GROSS"
              ? proratedBase + earningsTotal
              : proratedBase
          ) * value / 100;

        earningsTotal += amount;

        calculatedComponents.push({
          name: component.name,
          code: component.code,
          component_type: component.component_type,
          calculation_type: component.calculation_type,
          calculation_value: value,
          calculated_amount: amount,
        });
      }

      const gross = proratedBase + earningsTotal;

      for (const component of deductions) {
        const value = component.calculation_type === "FIXED"
          ? Number(component.amount ?? 0)
          : Number(component.percentage ?? 0);

        const amount = component.calculation_type === "FIXED"
          ? value * periodFactor
          : (
            component.percentage_base === "GROSS"
              ? gross
              : proratedBase
          ) * value / 100;

        deductionsTotal += amount;

        calculatedComponents.push({
          name: component.name,
          code: component.code,
          component_type: component.component_type,
          calculation_type: component.calculation_type,
          calculation_value: value,
          calculated_amount: amount,
        });
      }

      const rounded = (value: number) =>
        Math.round((value + Number.EPSILON) * 100) / 100;

      const itemResult = await client.query<{ id: string }>(
        `INSERT INTO payroll_items (
           payroll_run_id,
           employee_id,
           salary_assignment_id,
           employee_code,
           employee_name,
           salary_structure_name,
           currency,
           base_salary,
           period_days,
           earnings_total,
           deductions_total,
           gross_salary,
           net_salary
         )
         VALUES (
           $1, $2, $3, $4, $5, $6, $7,
           $8, $9, $10, $11, $12, $13
         )
         RETURNING id`,
        [
          run.id,
          assignment.employee_id,
          assignment.assignment_id,
          assignment.employee_code,
          assignment.employee_name,
          assignment.structure_name,
          assignment.currency,
          rounded(proratedBase),
          periodDays,
          rounded(earningsTotal),
          rounded(deductionsTotal),
          rounded(gross),
          rounded(gross - deductionsTotal),
        ]
      );

      const item = itemResult.rows[0];

      if (!item) {
        throw new Error("PAYROLL_ITEM_CREATION_FAILED");
      }

      for (const component of calculatedComponents) {
        await client.query(
          `INSERT INTO payroll_item_components (
             payroll_item_id,
             component_name,
             component_code,
             component_type,
             calculation_type,
             calculation_value,
             calculated_amount
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            item.id,
            component.name,
            component.code,
            component.component_type,
            component.calculation_type,
            component.calculation_value,
            rounded(component.calculated_amount),
          ]
        );
      }

      totalEarnings += rounded(earningsTotal);
      totalDeductions += rounded(deductionsTotal);
      totalNet += rounded(gross - deductionsTotal);
    }

    const employeeCount = assignmentsResult.rows.length;

    const updatedRun = await client.query<PayrollRun>(
      `UPDATE payroll_runs
       SET
         employee_count = $2,
         total_earnings = $3,
         total_deductions = $4,
         total_net_pay = $5
       WHERE id = $1
       RETURNING *`,
      [
        run.id,
        employeeCount,
        totalEarnings,
        totalDeductions,
        totalNet,
      ]
    );

    await client.query("COMMIT");

    return updatedRun.rows[0]!;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const findPayrollRuns = async (
  limit: number,
  offset: number,
  status?: string
) => {
  const values: unknown[] = [];
  let whereClause = "";

  if (status) {
    values.push(status);
    whereClause = `WHERE status = $${values.length}`;
  }

  const countResult = await pool.query<{ total: string }>(
    `SELECT COUNT(*)::text AS total
     FROM payroll_runs
     ${whereClause}`,
    values
  );

  const listValues = [...values, limit, offset];

  const result = await pool.query<PayrollRun>(
    `SELECT *
     FROM payroll_runs
     ${whereClause}
     ORDER BY period_start DESC
     LIMIT $${listValues.length - 1}
     OFFSET $${listValues.length}`,
    listValues
  );

  const total = Number(countResult.rows[0]?.total ?? 0);

  return {
    data: result.rows,
    pagination: {
      total,
      page: Math.floor(offset / limit) + 1,
      limit,
      total_pages: Math.ceil(total / limit),
    },
  };
};

export const findPayrollRunById = async (id: string) => {
  const runResult = await pool.query<PayrollRun>(
    `SELECT *
     FROM payroll_runs
     WHERE id = $1`,
    [id]
  );

  const run = runResult.rows[0];

  if (!run) {
    return null;
  }

  const itemsResult = await pool.query(
    `SELECT *
     FROM payroll_items
     WHERE payroll_run_id = $1
     ORDER BY employee_code`,
    [id]
  );

  return {
    ...run,
    items: itemsResult.rows,
  };
};

export const finalizePayrollRun = async (
  id: string,
  userId: string
): Promise<PayrollRun> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query<PayrollRun>(
      `UPDATE payroll_runs
       SET
         status = 'FINALIZED',
         finalized_by_user_id = $2,
         finalized_at = clock_timestamp()
       WHERE id = $1
         AND status = 'DRAFT'
       RETURNING *`,
      [id, userId]
    );

    const run = result.rows[0];

    if (!run) {
      const existing = await client.query(
        `SELECT id
         FROM payroll_runs
         WHERE id = $1`,
        [id]
      );

      if (!existing.rows[0]) {
        throw new Error("PAYROLL_RUN_NOT_FOUND");
      }

      throw new Error("PAYROLL_RUN_NOT_DRAFT");
    }

    await client.query("COMMIT");

    return run;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const cancelPayrollRun = async (id: string) => {
  const result = await pool.query<PayrollRun>(
    `UPDATE payroll_runs
     SET status = 'CANCELLED'
     WHERE id = $1
       AND status = 'DRAFT'
     RETURNING *`,
    [id]
  );

  if (result.rows[0]) {
    return result.rows[0];
  }

  const existing = await pool.query(
    `SELECT id, status
     FROM payroll_runs
     WHERE id = $1`,
    [id]
  );

  if (!existing.rows[0]) {
    throw new Error("PAYROLL_RUN_NOT_FOUND");
  }

  throw new Error("ONLY_DRAFT_PAYROLL_CAN_BE_CANCELLED");
};

export const findMyPayrollItems = async (
  employeeId: string,
  limit: number,
  offset: number
) => {
  const countResult = await pool.query<{ total: string }>(
    `SELECT COUNT(*)::text AS total
     FROM payroll_items pi
     INNER JOIN payroll_runs pr ON pr.id = pi.payroll_run_id
     WHERE pi.employee_id = $1
       AND pr.status = 'FINALIZED'`,
    [employeeId]
  );

  const result = await pool.query(
    `SELECT
       pi.*,
       pr.period_start,
       pr.period_end,
       pr.pay_date
     FROM payroll_items pi
     INNER JOIN payroll_runs pr ON pr.id = pi.payroll_run_id
     WHERE pi.employee_id = $1
       AND pr.status = 'FINALIZED'
     ORDER BY pr.period_start DESC
     LIMIT $2 OFFSET $3`,
    [employeeId, limit, offset]
  );

  const total = Number(countResult.rows[0]?.total ?? 0);

  return {
    data: result.rows,
    pagination: {
      total,
      page: Math.floor(offset / limit) + 1,
      limit,
      total_pages: Math.ceil(total / limit),
    },
  };
};

export const findMyPayrollItemById = async (
  itemId: string,
  employeeId: string
): Promise<PayrollItemDetails | null> => {
  const itemResult = await pool.query<PayrollItemDetails>(
    `SELECT
       pi.*,
       pr.period_start,
       pr.period_end,
       pr.pay_date
     FROM payroll_items pi
     INNER JOIN payroll_runs pr ON pr.id = pi.payroll_run_id
     WHERE pi.id = $1
       AND pi.employee_id = $2
       AND pr.status = 'FINALIZED'`,
    [itemId, employeeId]
  );

  const item = itemResult.rows[0];

  if (!item) {
    return null;
  }

  const components = await pool.query(
    `SELECT
       id,
       component_name,
       component_code,
       component_type,
       calculation_type,
       calculation_value::text,
       calculated_amount::text
     FROM payroll_item_components
     WHERE payroll_item_id = $1
     ORDER BY component_type, component_name`,
    [itemId]
  );

  return {
    ...item,
    components: components.rows,
  };
};
