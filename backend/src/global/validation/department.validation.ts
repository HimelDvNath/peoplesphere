import { z } from "zod";

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(1, "Department name is required").max(100),
  code: z
    .string()
    .trim()
    .min(1, "Department code is required")
    .max(30)
    .regex(
      /^[A-Za-z0-9_-]+$/,
      "Department code can contain letters, numbers, hyphens and underscores only",
    ),
  description: z.string().trim().max(500).nullable().optional(),
});

export const updateDepartmentSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    code: z
      .string()
      .trim()
      .min(1)
      .max(30)
      .regex(/^[A-Za-z0-9_-]+$/)
      .optional(),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const updateDepartmentStatusSchema = z.object({
  is_active: z.boolean(),
});

export const departmentListQuerySchema = z.object({
  search: z.string().trim().optional(),
  is_active: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type CreateDepartmentInput = z.infer<
  typeof createDepartmentSchema
>;

export type UpdateDepartmentInput = z.infer<
  typeof updateDepartmentSchema
>;

export type UpdateDepartmentStatusInput = z.infer<
  typeof updateDepartmentStatusSchema
>;