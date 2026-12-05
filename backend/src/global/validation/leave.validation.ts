
import { z } from "zod";

const uuidSchema = z.string().uuid();

const dateSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  "Date must be in YYYY-MM-DD format"
);

const paginationSchema = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

export const createLeaveTypeSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(30)
    .regex(/^[A-Z0-9_-]+$/),
  description: z.string().trim().max(2000).optional(),
  annual_quota: z.number().min(0).max(365),
  max_consecutive_days: z.number().positive().max(365).nullable().optional(),
  is_paid: z.boolean().default(true),
}).strict();

export const updateLeaveTypeSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  annual_quota: z.number().min(0).max(365).optional(),
  max_consecutive_days: z.number().positive().max(365).nullable().optional(),
  is_paid: z.boolean().optional(),
  is_active: z.boolean().optional(),
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  "At least one field is required"
);

export const createLeaveApplicationSchema = z.object({
  leave_type_id: uuidSchema,
  start_date: dateSchema,
  end_date: dateSchema,
  reason: z.string().trim().min(5).max(2000),
}).strict().refine(
  (data) => data.end_date >= data.start_date,
  {
    message: "End date must be on or after start date",
    path: ["end_date"],
  }
);

export const leaveApplicationListQuerySchema = z.object({
  ...paginationSchema,
  employee_id: uuidSchema.optional(),
  leave_type_id: uuidSchema.optional(),
  status: z.enum([
    "PENDING",
    "APPROVED",
    "REJECTED",
    "CANCELLED",
  ]).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
}).strict().refine(
  (data) => !data.from || !data.to || data.to >= data.from,
  {
    message: "to must be on or after from",
    path: ["to"],
  }
);

export const allocateLeaveBalanceSchema = z.object({
  employee_id: uuidSchema,
  leave_type_id: uuidSchema,
  leave_year: z.number().int().min(2000).max(2200),
  days: z.number().positive().max(365),
  description: z.string().trim().max(1000).optional(),
}).strict();

export const reviewLeaveApplicationSchema = z.object({
  rejection_reason: z.string().trim().min(3).max(1000).optional(),
}).strict();

export const leaveYearQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2200).optional(),
}).strict();

export type CreateLeaveTypeValidatedInput =
  z.infer<typeof createLeaveTypeSchema>;

export type UpdateLeaveTypeValidatedInput =
  z.infer<typeof updateLeaveTypeSchema>;

export type CreateLeaveApplicationValidatedInput =
  z.infer<typeof createLeaveApplicationSchema>;

export type AllocateLeaveBalanceValidatedInput =
  z.infer<typeof allocateLeaveBalanceSchema>;
