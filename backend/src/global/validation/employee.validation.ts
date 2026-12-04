import { z } from "zod";

export const createEmployeeSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, "First name is required")
    .max(100),

  last_name: z
    .string()
    .trim()
    .min(1, "Last name is required")
    .max(100),

  personal_email: z
    .string()
    .trim()
    .email("Invalid email address")
    .optional()
    .nullable(),

  phone: z
    .string()
    .trim()
    .min(5, "Phone number is too short")
    .max(20),

  date_of_birth: z
    .string()
    .date("Invalid date of birth")
    .optional()
    .nullable(),

  gender: z
    .enum(["MALE", "FEMALE", "OTHER"])
    .optional()
    .nullable(),

  blood_group: z
    .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
    .optional()
    .nullable(),

  marital_status: z
    .enum(["SINGLE", "MARRIED", "DIVORCED", "WIDOWED"])
    .optional()
    .nullable(),
});

export type CreateEmployeeInput = z.infer<
  typeof createEmployeeSchema
>;

// Update employee personal information
export const updateEmployeeSchema = createEmployeeSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export type UpdateEmployeeInput = z.infer<
  typeof updateEmployeeSchema
>;

// Create a new employment record
export const createEmploymentSchema = z.object({
  job_position_id: z.string().uuid(),
  reporting_manager_id: z.string().uuid().nullable().optional(),
  joining_date: z.string().date(),
  employment_type: z.enum([
    "PERMANENT",
    "CONTRACTUAL",
    "INTERN",
    "PART_TIME",
  ]),
  employment_status: z
    .enum(["PROBATION", "ACTIVE"])
    .default("PROBATION"),
  probation_end_date: z.string().date().nullable().optional(),
  confirmation_date: z.string().date().nullable().optional(),
});

export type CreateEmploymentInput = z.infer<
  typeof createEmploymentSchema
>;

// Update employment information
export const updateEmploymentSchema = z
  .object({
    job_position_id: z.string().uuid().optional(),
    reporting_manager_id: z.string().uuid().nullable().optional(),
    employment_type: z
      .enum(["PERMANENT", "CONTRACTUAL", "INTERN", "PART_TIME"])
      .optional(),
    probation_end_date: z.string().date().nullable().optional(),
    confirmation_date: z.string().date().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export type UpdateEmploymentInput = z.infer<
  typeof updateEmploymentSchema
>;

// Update employee employment status
export const updateEmploymentStatusSchema = z.object({
  employment_status: z.enum([
    "PROBATION",
    "ACTIVE",
    "RESIGNED",
    "TERMINATED",
  ]),
});

export type UpdateEmploymentStatusInput = z.infer<
  typeof updateEmploymentStatusSchema
>;

export const createEmployeeAddressSchema = z.object({
  address_type: z.enum(["PRESENT", "PERMANENT"]),
  address_line: z.string().trim().min(1).max(255),
  city: z.string().trim().max(100).nullable().optional(),
  district: z.string().trim().max(100).nullable().optional(),
  postal_code: z.string().trim().max(20).nullable().optional(),
  country: z.string().trim().min(1).max(100).default("Bangladesh"),
});

export type CreateEmployeeAddressInput = z.infer<
  typeof createEmployeeAddressSchema
>;

export const updateEmployeeAddressSchema = z
  .object({
    address_line: z.string().trim().min(1).max(255).optional(),
    city: z.string().trim().max(100).nullable().optional(),
    district: z.string().trim().max(100).nullable().optional(),
    postal_code: z.string().trim().max(20).nullable().optional(),
    country: z.string().trim().min(1).max(100).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export type UpdateEmployeeAddressInput = z.infer<
  typeof updateEmployeeAddressSchema
>;