
export const PAYROLL_FREQUENCIES = [
  "MONTHLY",
  "WEEKLY",
  "CUSTOM",
] as const;

export type PayrollFrequency =
  (typeof PAYROLL_FREQUENCIES)[number];

export const SALARY_COMPONENT_TYPES = [
  "EARNING",
  "DEDUCTION",
] as const;

export type SalaryComponentType =
  (typeof SALARY_COMPONENT_TYPES)[number];

export const SALARY_CALCULATION_TYPES = [
  "FIXED",
  "PERCENTAGE",
] as const;

export type SalaryCalculationType =
  (typeof SALARY_CALCULATION_TYPES)[number];

export const PAYROLL_RUN_STATUSES = [
  "DRAFT",
  "FINALIZED",
  "CANCELLED",
] as const;

export type PayrollRunStatus =
  (typeof PAYROLL_RUN_STATUSES)[number];

export interface SalaryComponent {
  id: string;
  name: string;
  code: string;
  component_type: SalaryComponentType;
  calculation_type: SalaryCalculationType;
  description: string | null;
  is_taxable: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateSalaryComponentInput {
  name: string;
  code: string;
  component_type: SalaryComponentType;
  calculation_type: SalaryCalculationType;
  description?: string | undefined;
  is_taxable: boolean;
}

export interface SalaryStructure {
  id: string;
  name: string;
  description: string | null;
  currency: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateSalaryStructureInput {
  name: string;
  description?: string | undefined;
  currency: string;
}

export interface SalaryStructureComponentInput {
  salary_component_id: string;
  amount?: number | undefined;
  percentage?: number | undefined;
  percentage_base?: "BASIC" | "GROSS" | undefined;
}

export interface AssignSalaryStructureComponentsInput {
  components: SalaryStructureComponentInput[];
}

export interface CreateSalaryAssignmentInput {
  employee_id: string;
  salary_structure_id: string;
  base_salary: number;
  effective_from: string;
  notes?: string | undefined;
}

export interface SalaryAssignment {
  id: string;
  employee_id: string;
  salary_structure_id: string;
  base_salary: string;
  effective_from: string;
  effective_to: string | null;
  status: "ACTIVE" | "INACTIVE";
  notes: string | null;
  created_at: string;
}

export interface PayrollSetting {
  id: string;
  frequency: PayrollFrequency;
  custom_period_days: number | null;
  effective_from: string;
  is_active: boolean;
  updated_at: string;
}

export interface UpdatePayrollSettingInput {
  frequency: PayrollFrequency;
  custom_period_days?: number | null | undefined;
  effective_from: string;
}

export interface CreatePayrollRunInput {
  period_start: string;
  period_end: string;
  pay_date: string;
}

export interface PayrollRun {
  id: string;
  period_start: string;
  period_end: string;
  pay_date: string;
  frequency: PayrollFrequency;
  status: PayrollRunStatus;
  employee_count: number;
  total_earnings: string;
  total_deductions: string;
  total_net_pay: string;
  created_at: string;
  finalized_at: string | null;
}

export interface PayrollItem {
  id: string;
  payroll_run_id: string;
  employee_id: string;
  employee_code: string;
  employee_name: string;
  salary_structure_name: string;
  currency: string;
  base_salary: string;
  period_days: number;
  earnings_total: string;
  deductions_total: string;
  gross_salary: string;
  net_salary: string;
}

export interface PayrollItemComponent {
  id: string;
  component_name: string;
  component_code: string;
  component_type: SalaryComponentType;
  calculation_type: SalaryCalculationType;
  calculation_value: string;
  calculated_amount: string;
}

export interface PayrollItemDetails extends PayrollItem {
  components: PayrollItemComponent[];
}
