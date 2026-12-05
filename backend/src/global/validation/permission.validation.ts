
import { z } from "zod";

const permissionNameSchema = z
  .string()
  .trim()
  .min(3)
  .max(100)
  .regex(
    /^[a-z][a-z0-9]*(\.[a-z][a-z0-9_]*)+$/,
    "Permission name must follow module.action format, e.g. employee.read",
  );

const moduleSchema = z
  .string()
  .trim()
  .min(2)
  .max(50)
  .regex(/^[A-Z][A-Z0-9_]*$/);

export const createPermissionSchema = z.object({
  name: permissionNameSchema,
  module: moduleSchema,
  description: z.string().trim().max(500).nullable().optional(),
});

export const updatePermissionSchema = z
  .object({
    name: permissionNameSchema.optional(),
    module: moduleSchema.optional(),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.module !== undefined ||
      data.description !== undefined,
    "At least one field is required",
  );

export const permissionListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  module: moduleSchema.optional(),
});

export const replaceRolePermissionsSchema = z.object({
  permission_ids: z.array(z.string().uuid()).max(200),
});

export type CreatePermissionInput = z.infer<
  typeof createPermissionSchema
>;

export type UpdatePermissionInput = z.infer<
  typeof updatePermissionSchema
>;

export type PermissionListQuery = z.infer<
  typeof permissionListQuerySchema
>;

export type ReplaceRolePermissionsInput = z.infer<
  typeof replaceRolePermissionsSchema
>;
