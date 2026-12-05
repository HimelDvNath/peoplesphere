import { z } from "zod";

const uuidSchema = z.string().uuid();

const dateSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  "Date must use YYYY-MM-DD format."
);

const ratingSchema = z.number().min(0).max(5);

export const createPerformanceCycleSchema = z
  .object({
    name: z.string().trim().min(2).max(150),
    description: z.string().trim().max(5000).optional(),
    start_date: dateSchema,
    end_date: dateSchema,
  })
  .strict()
  .refine(
    (data) => data.start_date <= data.end_date,
    {
      message: "End date must be on or after start date.",
      path: ["end_date"],
    }
  );

export const updatePerformanceCycleStatusSchema = z
  .object({
    status: z.enum([
      "DRAFT",
      "ACTIVE",
      "UNDER_REVIEW",
      "COMPLETED",
      "CANCELLED",
    ]),
  })
  .strict();

export const createPerformanceGoalSchema = z
  .object({
    cycle_id: uuidSchema,
    title: z.string().trim().min(2).max(200),
    description: z.string().trim().max(5000).optional(),
    measurement_criteria: z.string().trim().max(2000).optional(),
    target_value: z.string().trim().max(255).optional(),
    weight: z.number().min(0).max(100),
  })
  .strict();

export const updatePerformanceGoalSchema = z
  .object({
    title: z.string().trim().min(2).max(200).optional(),
    description: z.string().trim().max(5000).optional(),
    measurement_criteria: z.string().trim().max(2000).optional(),
    target_value: z.string().trim().max(255).optional(),
    weight: z.number().min(0).max(100).optional(),
    progress_percentage: z.number().min(0).max(100).optional(),
    status: z.enum([
      "DRAFT",
      "ACTIVE",
      "COMPLETED",
      "CANCELLED",
    ]).optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided."
  );

export const submitSelfAssessmentSchema = z
  .object({
    self_rating: ratingSchema,
    self_comments: z.string().trim().min(1).max(5000),
  })
  .strict();

export const submitManagerAssessmentSchema = z
  .object({
    manager_rating: ratingSchema,
    manager_comments: z.string().trim().min(1).max(5000),
  })
  .strict();

export const finalizePerformanceReviewSchema = z
  .object({
    final_rating: ratingSchema,
    hr_comments: z.string().trim().min(1).max(5000),
  })
  .strict();

export const performanceCycleListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum([
      "DRAFT",
      "ACTIVE",
      "UNDER_REVIEW",
      "COMPLETED",
      "CANCELLED",
    ]).optional(),
    search: z.string().trim().max(150).optional(),
  })
  .strict();

export const performanceGoalListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    cycle_id: uuidSchema.optional(),
    employee_id: uuidSchema.optional(),
    status: z.enum([
      "DRAFT",
      "ACTIVE",
      "COMPLETED",
      "CANCELLED",
    ]).optional(),
  })
  .strict();

export const performanceReviewListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    cycle_id: uuidSchema.optional(),
    employee_id: uuidSchema.optional(),
    status: z.enum([
      "DRAFT",
      "SELF_SUBMITTED",
      "MANAGER_REVIEWED",
      "FINALIZED",
    ]).optional(),
  })
  .strict();

export type CreatePerformanceCycleInput = z.infer<
  typeof createPerformanceCycleSchema
>;

export type CreatePerformanceGoalInput = z.infer<
  typeof createPerformanceGoalSchema
>;

export type UpdatePerformanceGoalInput = z.infer<
  typeof updatePerformanceGoalSchema
>;

export type SubmitSelfAssessmentInput = z.infer<
  typeof submitSelfAssessmentSchema
>;

export type SubmitManagerAssessmentInput = z.infer<
  typeof submitManagerAssessmentSchema
>;

export type FinalizePerformanceReviewInput = z.infer<
  typeof finalizePerformanceReviewSchema
>;