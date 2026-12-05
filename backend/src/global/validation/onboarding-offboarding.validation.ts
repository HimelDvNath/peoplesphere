
import { z } from "zod";

const uuidSchema = z.string().uuid();

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const onboardingFiltersSchema = z.object({
  employee_id: uuidSchema.optional(),
  status: z.enum(["IN_PROGRESS", "COMPLETED", "CANCELLED"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createOnboardingSchema = z.object({
  employee_id: uuidSchema,
  start_date: dateSchema,
  expected_completion_date: dateSchema.optional(),
  notes: z.string().trim().max(2000).optional(),
}).refine(
  (data) =>
    !data.expected_completion_date ||
    data.expected_completion_date >= data.start_date,
  {
    message: "Expected completion date cannot be before start date",
    path: ["expected_completion_date"],
  },
);

export const createOnboardingTaskSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(2000).optional(),
  assigned_to_employee_id: uuidSchema.optional(),
  due_date: dateSchema.optional(),
});

export const exitRequestFiltersSchema = z.object({
  employee_id: uuidSchema.optional(),
  status: z.enum([
    "PENDING",
    "APPROVED",
    "REJECTED",
    "COMPLETED",
    "CANCELLED",
  ]).optional(),
  exit_type: z.enum([
    "RESIGNATION",
    "TERMINATION",
    "CONTRACT_END",
    "OTHER",
  ]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createExitRequestSchema = z.object({
  employee_id: uuidSchema.optional(),
  exit_type: z.enum([
    "RESIGNATION",
    "TERMINATION",
    "CONTRACT_END",
    "OTHER",
  ]),
  reason: z.string().trim().min(3).max(3000),
  requested_last_working_date: dateSchema,
});

export const approveExitSchema = z.object({
  approved_last_working_date: dateSchema,
  hr_remarks: z.string().trim().max(2000).optional(),
});

export const createClearanceSchema = z.object({
  department_name: z.string().trim().min(2).max(150),
  clearance_note: z.string().trim().max(2000).optional(),
});

export const rejectExitSchema = z.object({
  hr_remarks: z.string().trim().min(2).max(2000),
});
