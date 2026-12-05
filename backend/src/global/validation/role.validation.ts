
import { z } from "zod";

export const createRoleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Role name must be at least 2 characters")
    .max(50, "Role name cannot exceed 50 characters")
    .regex(
      /^[A-Z][A-Z0-9_]*$/,
      "Role name must contain uppercase letters, numbers or underscores",
    ),
  description: z.string().trim().max(500).nullable().optional(),
});

export const roleListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
});

export const updateRoleSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(50)
      .regex(/^[A-Z][A-Z0-9_]*$/)
      .optional(),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined || data.description !== undefined,
    "At least one field is required",
  );

export type CreateRoleInput = z.infer<typeof createRoleSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
export type RoleListQuery = z.infer<typeof roleListQuerySchema>;
