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
}).refine(
  (data) => !data.probation_end_date || data.probation_end_date >= data.joining_date,
  { path: ["probation_end_date"], message: "Probation end date cannot precede joining date" }
).refine(
  (data) => !data.confirmation_date || data.confirmation_date >= data.joining_date,
  { path: ["confirmation_date"], message: "Confirmation date cannot precede joining date" }
);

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
export const createEmployeeDocumentSchema = z.object({
  document_type: z.enum([
    "NID",
    "PASSPORT",
    "CV",
    "CERTIFICATE",
    "OTHER",
  ]),
  document_number: z.string().trim().max(100).nullable().optional(),
  file_url: z.string().trim().url("Invalid document URL"),
  expiry_date: z.string().date().nullable().optional(),
});

export type CreateEmployeeDocumentInput = z.infer<
  typeof createEmployeeDocumentSchema
>;

export const updateEmployeeDocumentSchema = z
  .object({
    document_type: z.enum([
      "NID",
      "PASSPORT",
      "CV",
      "CERTIFICATE",
      "OTHER",
    ]).optional(),
    document_number: z.string().trim().max(100).nullable().optional(),
    file_url: z.string().trim().url().optional(),
    expiry_date: z.string().date().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export type UpdateEmployeeDocumentInput = z.infer<
  typeof updateEmployeeDocumentSchema
>;

export const createEmployeeEducationSchema = z.object({
  degree: z.string().trim().min(1).max(150),
  institution: z.string().trim().min(1).max(200),
  subject: z.string().trim().max(150).nullable().optional(),
  passing_year: z.number().int().min(1900).max(2100).nullable().optional(),
  result: z.string().trim().max(100).nullable().optional(),
});

export type CreateEmployeeEducationInput = z.infer<
  typeof createEmployeeEducationSchema
>;

export const updateEmployeeEducationSchema = z
  .object({
    degree: z.string().trim().min(1).max(150).optional(),
    institution: z.string().trim().min(1).max(200).optional(),
    subject: z.string().trim().max(150).nullable().optional(),
    passing_year: z.number().int().min(1900).max(2100).nullable().optional(),
    result: z.string().trim().max(100).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export type UpdateEmployeeEducationInput = z.infer<
  typeof updateEmployeeEducationSchema
>;

export const createEmployeeExperienceSchema = z
  .object({
    company_name: z.string().trim().min(1).max(200),
    designation: z.string().trim().min(1).max(150),
    start_date: z.string().date(),
    end_date: z.string().date().nullable().optional(),
    responsibilities: z.string().trim().nullable().optional(),
  })
  .refine(
    (data) =>
      !data.end_date || data.end_date >= data.start_date,
    {
      message: "End date cannot be before start date",
      path: ["end_date"],
    }
  );

export type CreateEmployeeExperienceInput = z.infer<
  typeof createEmployeeExperienceSchema
>;

export const updateEmployeeExperienceSchema = z
  .object({
    company_name: z.string().trim().min(1).max(200).optional(),
    designation: z.string().trim().min(1).max(150).optional(),
    start_date: z.string().date().optional(),
    end_date: z.string().date().nullable().optional(),
    responsibilities: z.string().trim().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export type UpdateEmployeeExperienceInput = z.infer<
  typeof updateEmployeeExperienceSchema
>;
