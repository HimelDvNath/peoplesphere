
import { z } from "zod";

const uuidSchema = z.string().uuid();

const dateSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  "Date must be in YYYY-MM-DD format"
);

export const createSalaryComponentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(40)
    .regex(/^[A-Z0-9_-]+$/),
  component_type: z.enum(["EARNING", "DEDUCTION"]),
  calculation_type: z.enum(["FIXED", "PERCENTAGE"]),
  description: z.string().trim().max(2000).optional(),
  is_taxable: z.boolean().default(false),
}).strict();

export const createSalaryStructureSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional(),
  currency: z.string().trim().length(3).default("BDT"),
}).strict();

export const assignStructureComponentsSchema = z.object({
  components: z.array(
    z.object({
      salary_component_id: uuidSchema,
      amount: z.number().min(0).optional(),
      percentage: z.number().min(0).max(1000).optional(),
      percentage_base: z.enum(["BASIC", "GROSS"]).optional(),
    }).strict().refine(
      (item) =>
        (item.amount !== undefined &&
          item.percentage === undefined &&
          item.percentage_base === undefined) ||
        (item.amount === undefined &&
          item.percentage !== undefined &&
          item.percentage_base !== undefined),
      "Provide either amount OR percentage with percentage_base"
    )
  ).max(50),
}).strict();

export const createSalaryAssignmentSchema = z.object({
  employee_id: uuidSchema,
  salary_structure_id: uuidSchema,
  base_salary: z.number().positive().max(100000000),
  effective_from: dateSchema,
  notes: z.string().trim().max(2000).optional(),
}).strict();

export const updatePayrollSettingSchema = z.object({
  frequency: z.enum(["MONTHLY", "WEEKLY", "CUSTOM"]),
  custom_period_days: z.number().int().min(1).max(365).nullable().optional(),
  effective_from: dateSchema,
}).strict().superRefine((data, ctx) => {
  if (
    data.frequency === "CUSTOM" &&
    (!data.custom_period_days || data.custom_period_days < 1)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["custom_period_days"],
      message: "CUSTOM frequency requires custom_period_days",
    });
  }

  if (
    data.frequency !== "CUSTOM" &&
    data.custom_period_days !== undefined &&
    data.custom_period_days !== null
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["custom_period_days"],
      message: "custom_period_days is only valid for CUSTOM frequency",
    });
  }
});

export const createPayrollRunSchema = z.object({
  period_start: dateSchema,
  period_end: dateSchema,
  pay_date: dateSchema,
}).strict().refine(
  (data) => data.period_end >= data.period_start,
  {
    path: ["period_end"],
    message: "Period end must be on or after period start",
  }
);

export const payrollListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["DRAFT", "FINALIZED", "CANCELLED"]).optional(),
}).strict();

export type CreateSalaryComponentValidatedInput =
  z.infer<typeof createSalaryComponentSchema>;

export type CreateSalaryStructureValidatedInput =
  z.infer<typeof createSalaryStructureSchema>;

export type CreateSalaryAssignmentValidatedInput =
  z.infer<typeof createSalaryAssignmentSchema>;

export type UpdatePayrollSettingValidatedInput =
  z.infer<typeof updatePayrollSettingSchema>;

export type CreatePayrollRunValidatedInput =
  z.infer<typeof createPayrollRunSchema>;
