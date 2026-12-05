
export const REQUISITION_STATUSES = [
  "DRAFT",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "OPEN",
  "CLOSED",
  "CANCELLED",
] as const;

export type RequisitionStatus =
  (typeof REQUISITION_STATUSES)[number];

export const APPLICATION_STATUSES = [
  "APPLIED",
  "SCREENING",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "OFFERED",
  "HIRED",
  "REJECTED",
  "WITHDRAWN",
] as const;

export type ApplicationStatus =
  (typeof APPLICATION_STATUSES)[number];

export const INTERVIEW_TYPES = [
  "PHONE",
  "VIDEO",
  "ONSITE",
  "TECHNICAL",
  "HR",
] as const;

export type InterviewType =
  (typeof INTERVIEW_TYPES)[number];

export const INTERVIEW_STATUSES = [
  "SCHEDULED",
  "COMPLETED",
  "CANCELLED",
  "RESCHEDULED",
] as const;

export type InterviewStatus =
  (typeof INTERVIEW_STATUSES)[number];

export const INTERVIEW_RECOMMENDATIONS = [
  "STRONG_YES",
  "YES",
  "NEUTRAL",
  "NO",
  "STRONG_NO",
] as const;

export type InterviewRecommendation =
  (typeof INTERVIEW_RECOMMENDATIONS)[number];

export const OFFER_STATUSES = [
  "DRAFT",
  "SENT",
  "ACCEPTED",
  "REJECTED",
  "EXPIRED",
  "WITHDRAWN",
] as const;

export type OfferStatus =
  (typeof OFFER_STATUSES)[number];

export interface CreateRequisitionInput {
  job_position_id: string;
  title: string;
  description?: string | undefined;
  requirements?: string | undefined;
  employment_type: string;
  vacancies: number;
  min_salary?: number | null | undefined;
  max_salary?: number | null | undefined;
  closing_date?: string | null | undefined;
}

export interface Candidate {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  current_company: string | null;
  current_designation: string | null;
  total_experience_years: string | null;
  resume_url: string | null;
  source: string | null;
  status: string;
  created_at: string;
}

export interface CreateCandidateInput {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | undefined;
  current_company?: string | undefined;
  current_designation?: string | undefined;
  total_experience_years?: number | undefined;
  resume_url?: string | undefined;
  linkedin_url?: string | undefined;
  portfolio_url?: string | undefined;
  source?: string | undefined;
  notes?: string | undefined;
}

export interface CreateApplicationInput {
  requisition_id: string;
  candidate_id: string;
  cover_letter?: string | undefined;
  expected_salary?: number | undefined;
  notice_period_days?: number | undefined;
}

export interface UpdateApplicationStatusInput {
  status: ApplicationStatus;
  rejection_reason?: string | undefined;
}

export interface CreateInterviewInput {
  application_id: string;
  round_name: string;
  interview_type: InterviewType;
  scheduled_at: string;
  duration_minutes: number;
  location_or_link?: string | undefined;
}

export interface SubmitInterviewFeedbackInput {
  technical_score?: number | undefined;
  communication_score?: number | undefined;
  problem_solving_score?: number | undefined;
  overall_score?: number | undefined;
  recommendation: InterviewRecommendation;
  comments: string;
}

export interface CreateJobOfferInput {
  application_id: string;
  offered_salary: number;
  currency: string;
  joining_date: string;
  offer_expiry_date: string;
  employment_type: string;
}

export interface ConvertAcceptedOfferInput {
  phone: string;
}
