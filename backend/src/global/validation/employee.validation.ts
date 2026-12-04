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