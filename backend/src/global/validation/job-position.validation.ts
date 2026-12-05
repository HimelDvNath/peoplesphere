
import { z } from "zod";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const uuidSchema = z.string().regex(UUID_REGEX, "Invalid UUID");

const employmentTypeSchema = z.enum([
  "PERMANENT",
  "CONTRACTUAL",
  "INTERN",
  "PART_TIME",
]);

export const createJobPositionSchema = z.object({
  department_id: uuidSchema,
  designation_id: uuidSchema,

  position_code: z
    .string()
    .trim()
    .min(1, "Position code is required")
    .max(50),

  description: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional(),

  employment_type: employmentTypeSchema
    .nullable()
    .optional(),

  reports_to_position_id: uuidSchema
    .nullable()
    .optional(),
});

export const updateJobPositionSchema = z
  .object({
    department_id: uuidSchema.optional(),
    designation_id: uuidSchema.optional(),

    position_code: z
      .string()
      .trim()
      .min(1)
      .max(50)
      .optional(),

    description: z
      .string()
      .trim()
      .max(1000)
      .nullable()
      .optional(),

    employment_type: employmentTypeSchema
      .nullable()
      .optional(),

    reports_to_position_id: uuidSchema
      .nullable()
      .optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required",
  );

export const updateJobPositionStatusSchema = z.object({
  is_active: z.boolean(),
});

export const jobPositionListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().optional(),

  department_id: uuidSchema.optional(),

  designation_id: uuidSchema.optional(),

  employment_type: employmentTypeSchema.optional(),

  is_active: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
});

export type CreateJobPositionRequest = z.infer<
  typeof createJobPositionSchema
>;

export type UpdateJobPositionRequest = z.infer<
  typeof updateJobPositionSchema
>;

export type UpdateJobPositionStatusRequest = z.infer<
  typeof updateJobPositionStatusSchema
>;

export type JobPositionListQuery = z.infer<
  typeof jobPositionListQuerySchema
>;
