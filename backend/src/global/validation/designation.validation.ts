import { z } from "zod";

export const createDesignationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Designation name is required")
    .max(100),

  code: z
    .string()
    .trim()
    .min(1, "Designation code is required")
    .max(30)
    .regex(
      /^[A-Za-z0-9_-]+$/,
      "Designation code can contain letters, numbers, hyphens and underscores only",
    ),

  level: z
    .number()
    .int("Level must be an integer")
    .min(1, "Level must be at least 1"),

  description: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional(),
});

export const updateDesignationSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),

    code: z
      .string()
      .trim()
      .min(1)
      .max(30)
      .regex(/^[A-Za-z0-9_-]+$/)
      .optional(),

    level: z.number().int().min(1).optional(),

    description: z.string().trim().max(500).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const updateDesignationStatusSchema = z.object({
  is_active: z.boolean(),
});

export const designationListQuerySchema = z.object({
  search: z.string().trim().optional(),
  is_active: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type CreateDesignationInput = z.infer<
  typeof createDesignationSchema
>;

export type UpdateDesignationInput = z.infer<
  typeof updateDesignationSchema
>;