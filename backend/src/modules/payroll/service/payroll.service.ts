
import {
  cancelPayrollRun as cancelPayrollRunRepository,
  createPayrollRun as createPayrollRunRepository,
  createSalaryComponent as createSalaryComponentRepository,
  createSalaryAssignment as createSalaryAssignmentRepository,
  createSalaryStructure as createSalaryStructureRepository,
  findEmployeeSalaryAssignments,
  findMyPayrollItemById,
  findMyPayrollItems,
  findPayrollRunById,
  findPayrollRuns,
  findPayrollSetting,
  findSalaryComponents,
  findSalaryStructureComponents,
  findSalaryStructures,
  finalizePayrollRun as finalizePayrollRunRepository,
  replaceSalaryStructureComponents,
  updatePayrollSetting as updatePayrollSettingRepository,
} from "../repository/payroll.repository.js";

import type {
  CreatePayrollRunInput,
  CreateSalaryAssignmentInput,
  CreateSalaryComponentInput,
  CreateSalaryStructureInput,
  SalaryStructureComponentInput,
  UpdatePayrollSettingInput,
} from "../types/payroll.types.js";

export class PayrollServiceError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "PayrollServiceError";
  }
}

const mapError = (error: unknown): never => {
  if (!(error instanceof Error)) {
    throw error;
  }

  const statusMap: Record<string, number> = {
    EMPLOYEE_NOT_FOUND: 404,
    NO_ACTIVE_EMPLOYMENT: 403,
    SALARY_STRUCTURE_NOT_FOUND: 404,
    SALARY_COMPONENT_NOT_FOUND: 404,
    SALARY_COMPONENT_VALUE_MISMATCH: 400,
    SALARY_EFFECTIVE_DATE_MUST_BE_LATER: 400,
    PAYROLL_SETTING_NOT_CONFIGURED: 400,
    PAYROLL_PERIOD_BEFORE_SETTING: 400,
    PAYROLL_PERIOD_DOES_NOT_MATCH_FREQUENCY: 400,
    PAYROLL_PERIOD_ALREADY_EXISTS: 409,
    NO_ELIGIBLE_EMPLOYEES_FOR_PAYROLL: 400,
    PAYROLL_RUN_CREATION_FAILED: 500,
    PAYROLL_ITEM_CREATION_FAILED: 500,
    PAYROLL_RUN_NOT_FOUND: 404,
    PAYROLL_RUN_NOT_DRAFT: 409,
    ONLY_DRAFT_PAYROLL_CAN_BE_CANCELLED: 409,
  };

  if (statusMap[error.message]) {
    throw new PayrollServiceError(
      statusMap[error.message]!,
      error.message
    );
  }

  if (error.message.includes("duplicate key")) {
    throw new PayrollServiceError(
      409,
      "A record with this value already exists"
    );
  }

  throw error;
};


// =========================================================
// Salary components
// =========================================================

export const getSalaryComponents = async () =>
  findSalaryComponents();

export const createSalaryComponent = async (
  data: CreateSalaryComponentInput
) => {
  try {
    return await createSalaryComponentRepository(data);
  } catch (error) {
    mapError(error);
  }
};


// =========================================================
// Salary structures
// =========================================================

export const getSalaryStructures = async () =>
  findSalaryStructures();

export const createSalaryStructure = async (
  data: CreateSalaryStructureInput
) => {
  try {
    return await createSalaryStructureRepository(data);
  } catch (error) {
    mapError(error);
  }
};

export const setSalaryStructureComponents = async (
  structureId: string,
  components: SalaryStructureComponentInput[]
) => {
  try {
    await replaceSalaryStructureComponents(
      structureId,
      components
    );

    return findSalaryStructureComponents(structureId);
  } catch (error) {
    mapError(error);
  }
};

export const getSalaryStructureComponents = async (
  structureId: string
) => findSalaryStructureComponents(structureId);


// =========================================================
// Employee salary assignments
// =========================================================

export const assignEmployeeSalary = async (
  data: CreateSalaryAssignmentInput,
  userId: string
) => {
  try {
    return await createSalaryAssignmentRepository(data, userId);
  } catch (error) {
    mapError(error);
  }
};

export const getEmployeeSalaryHistory = async (
  employeeId: string
) => findEmployeeSalaryAssignments(employeeId);


// =========================================================
// Payroll settings
// =========================================================

export const getPayrollSettings = async () =>
  findPayrollSetting();

export const configurePayrollSettings = async (
  data: UpdatePayrollSettingInput,
  userId: string
) => {
  try {
    return await updatePayrollSettingRepository(data, userId);
  } catch (error) {
    mapError(error);
  }
};


// =========================================================
// Payroll runs
// =========================================================

export const generatePayroll = async (
  data: CreatePayrollRunInput,
  userId: string
) => {
  try {
    return await createPayrollRunRepository(data, userId);
  } catch (error) {
    mapError(error);
  }
};

export const getPayrollRuns = async (
  page: number,
  limit: number,
  status?: string
) => {
  return findPayrollRuns(
    limit,
    (page - 1) * limit,
    status
  );
};

export const getPayrollRunById = async (id: string) => {
  const run = await findPayrollRunById(id);

  if (!run) {
    throw new PayrollServiceError(
      404,
      "PAYROLL_RUN_NOT_FOUND"
    );
  }

  return run;
};

export const finalizePayrollRun = async (
  id: string,
  userId: string
) => {
  try {
    return await finalizePayrollRunRepository(id, userId);
  } catch (error) {
    mapError(error);
  }
};

export const cancelPayrollRun = async (id: string) => {
  try {
    return await cancelPayrollRunRepository(id);
  } catch (error) {
    mapError(error);
  }
};


// =========================================================
// Employee payslips
// =========================================================

export const getMyPayslips = async (
  employeeId: string,
  page: number,
  limit: number
) => {
  return findMyPayrollItems(
    employeeId,
    limit,
    (page - 1) * limit
  );
};

export const getMyPayslipById = async (
  itemId: string,
  employeeId: string
) => {
  const item = await findMyPayrollItemById(
    itemId,
    employeeId
  );

  if (!item) {
    throw new PayrollServiceError(
      404,
      "PAYSLIP_NOT_FOUND"
    );
  }

  return item;
};
