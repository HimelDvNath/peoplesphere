
import { z } from "zod";

const uuidSchema = z.string().uuid();

const dateSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  "Date must be in YYYY-MM-DD format"
);

const employmentTypeSchema = z.enum([
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "TEMPORARY",
]);

export const createRequisitionSchema = z.object({
  job_position_id: uuidSchema,
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(10000).optional(),
  requirements: z.string().trim().max(10000).optional(),
  employment_type: employmentTypeSchema,
  vacancies: z.number().int().min(1).max(1000),
  min_salary: z.number().min(0).nullable().optional(),
  max_salary: z.number().min(0).nullable().optional(),
  closing_date: dateSchema.nullable().optional(),
}).strict().refine(
  (data) =>
    data.min_salary == null ||
    data.max_salary == null ||
    data.max_salary >= data.min_salary,
  {
    path: ["max_salary"],
    message: "Maximum salary must be greater than or equal to minimum salary",
  }
);

export const createCandidateSchema = z.object({
  first_name: z.string().trim().min(1).max(100),
  last_name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255).transform(
    (value) => value.toLowerCase()
  ),
  phone: z.string().trim().max(30).optional(),
  current_company: z.string().trim().max(150).optional(),
  current_designation: z.string().trim().max(150).optional(),
  total_experience_years: z.number().min(0).max(60).optional(),
  resume_url: z.string().trim().url().optional(),
  linkedin_url: z.string().trim().url().optional(),
  portfolio_url: z.string().trim().url().optional(),
  source: z.string().trim().max(50).optional(),
  notes: z.string().trim().max(5000).optional(),
}).strict();

export const createApplicationSchema = z.object({
  requisition_id: uuidSchema,
  candidate_id: uuidSchema,
  cover_letter: z.string().trim().max(10000).optional(),
  expected_salary: z.number().min(0).optional(),
  notice_period_days: z.number().int().min(0).max(365).optional(),
}).strict();

export const updateApplicationStatusSchema = z.object({
  status: z.enum([
    "SCREENING",
    "SHORTLISTED",
    "INTERVIEW",
    "SELECTED",
    "OFFERED",
    "HIRED",
    "REJECTED",
    "WITHDRAWN",
  ]),
  rejection_reason: z.string().trim().max(2000).optional(),
}).strict();

export const createInterviewSchema = z.object({
  application_id: uuidSchema,
  round_name: z.string().trim().min(2).max(100),
  interview_type: z.enum([
    "PHONE",
    "VIDEO",
    "ONSITE",
    "TECHNICAL",
    "HR",
  ]),
  scheduled_at: z.string().datetime({ offset: true }),
  duration_minutes: z.number().int().min(1).max(1440).default(60),
  location_or_link: z.string().trim().max(1000).optional(),
}).strict();

export const submitInterviewFeedbackSchema = z.object({
  technical_score: z.number().min(0).max(10).optional(),
  communication_score: z.number().min(0).max(10).optional(),
  problem_solving_score: z.number().min(0).max(10).optional(),
  overall_score: z.number().min(0).max(10).optional(),
  recommendation: z.enum([
    "STRONG_YES",
    "YES",
    "NEUTRAL",
    "NO",
    "STRONG_NO",
  ]),
  comments: z.string().trim().min(1).max(10000),
}).strict();

export const createJobOfferSchema = z.object({
  application_id: uuidSchema,
  offered_salary: z.number().positive(),
  currency: z.string().trim().length(3).default("BDT"),
  joining_date: dateSchema,
  offer_expiry_date: dateSchema,
  employment_type: employmentTypeSchema,
}).strict().refine(
  (data) => data.offer_expiry_date >= data.joining_date,
  {
    path: ["offer_expiry_date"],
    message: "Offer expiry date must be on or after joining date",
  }
);

export const convertAcceptedOfferSchema = z.object({
  phone: z.string().trim().min(5).max(20),
}).strict();

export const recruitmentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.string().optional(),
  search: z.string().trim().max(100).optional(),
}).strict();

export type CreateRequisitionValidatedInput =
  z.infer<typeof createRequisitionSchema>;

export type CreateCandidateValidatedInput =
  z.infer<typeof createCandidateSchema>;

export type CreateApplicationValidatedInput =
  z.infer<typeof createApplicationSchema>;

export type CreateInterviewValidatedInput =
  z.infer<typeof createInterviewSchema>;

export type SubmitInterviewFeedbackValidatedInput =
  z.infer<typeof submitInterviewFeedbackSchema>;

export type CreateJobOfferValidatedInput =
  z.infer<typeof createJobOfferSchema>;
export type ConvertAcceptedOfferInput = z.infer<
  typeof convertAcceptedOfferSchema
>;
