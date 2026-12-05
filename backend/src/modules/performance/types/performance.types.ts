export const PERFORMANCE_CYCLE_STATUSES = [
  "DRAFT",
  "ACTIVE",
  "UNDER_REVIEW",
  "COMPLETED",
  "CANCELLED",
] as const;

export type PerformanceCycleStatus =
  (typeof PERFORMANCE_CYCLE_STATUSES)[number];

export const PERFORMANCE_GOAL_STATUSES = [
  "DRAFT",
  "ACTIVE",
  "COMPLETED",
  "CANCELLED",
] as const;

export type PerformanceGoalStatus =
  (typeof PERFORMANCE_GOAL_STATUSES)[number];

export const PERFORMANCE_REVIEW_STATUSES = [
  "DRAFT",
  "SELF_SUBMITTED",
  "MANAGER_REVIEWED",
  "FINALIZED",
] as const;

export type PerformanceReviewStatus =
  (typeof PERFORMANCE_REVIEW_STATUSES)[number];

export interface CreatePerformanceCycleInput {
  name: string;
  description?: string | undefined;
  start_date: string;
  end_date: string;
}

export interface UpdatePerformanceCycleStatusInput {
  status: PerformanceCycleStatus;
}

export interface CreatePerformanceGoalInput {
  cycle_id: string;
  title: string;
  description?: string | undefined;
  measurement_criteria?: string | undefined;
  target_value?: string | undefined;
  weight: number;
}

export interface UpdatePerformanceGoalInput {
  title?: string | undefined;
  description?: string | undefined;
  measurement_criteria?: string | undefined;
  target_value?: string | undefined;
  weight?: number | undefined;
  progress_percentage?: number | undefined;
  status?: PerformanceGoalStatus | undefined;
}

export interface SubmitSelfAssessmentInput {
  self_rating: number;
  self_comments: string;
}

export interface SubmitManagerAssessmentInput {
  manager_rating: number;
  manager_comments: string;
}

export interface FinalizePerformanceReviewInput {
  final_rating: number;
  hr_comments: string;
}

export interface PerformanceCycleFilters {
  status?: PerformanceCycleStatus | undefined;
  search?: string | undefined;
}

export interface PerformanceListQuery extends PerformanceCycleFilters {
  page: number;
  limit: number;
}

export interface PerformanceGoalFilters {
  cycle_id?: string | undefined;
  employee_id?: string | undefined;
  status?: PerformanceGoalStatus | undefined;
}

export interface PerformanceReviewFilters {
  cycle_id?: string | undefined;
  employee_id?: string | undefined;
  status?: PerformanceReviewStatus | undefined;
}