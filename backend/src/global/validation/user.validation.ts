
import { z } from "zod";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const uuidSchema = z.string().regex(UUID_REGEX, "Invalid UUID");

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must not exceed 72 characters")
  .regex(/[a-z]/, "Password must contain a lowercase letter")
  .regex(/[A-Z]/, "Password must contain an uppercase letter")
  .regex(/[0-9]/, "Password must contain a number");

export const createUserSchema = z.object({
  employee_id: uuidSchema,

  username: z
    .string()
    .trim()
    .min(3)
    .max(50)
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username may contain letters, numbers, dots, underscores and hyphens",
    ),

  password: passwordSchema,
});

export const userListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  account_status: z
    .enum(["PENDING", "ACTIVE", "LOCKED", "DISABLED"])
    .optional(),
});

export const updateUsernameSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(50)
    .regex(/^[a-zA-Z0-9._-]+$/),
});

export const updateUserStatusSchema = z.object({
  account_status: z.enum([
    "PENDING",
    "ACTIVE",
    "LOCKED",
    "DISABLED",
  ]),
});

export const resetUserPasswordSchema = z.object({
  new_password: passwordSchema,
});

export const updateUserRolesSchema = z.object({
  role_ids: z.array(uuidSchema).min(1).max(20),
});

export type CreateUserRequest = z.infer<typeof createUserSchema>;
export type UserListQuery = z.infer<typeof userListQuerySchema>;
export type UpdateUsernameRequest = z.infer<typeof updateUsernameSchema>;
export type UpdateUserStatusRequest = z.infer<typeof updateUserStatusSchema>;
export type ResetUserPasswordRequest = z.infer<
  typeof resetUserPasswordSchema
>;
export type UpdateUserRolesRequest = z.infer<
  typeof updateUserRolesSchema
>;
