import * as repository from "../repository/performance.repository.js";
import type {
  CreatePerformanceCycleInput,
  CreatePerformanceGoalInput,
  UpdatePerformanceGoalInput,
  SubmitSelfAssessmentInput,
  SubmitManagerAssessmentInput,
  FinalizePerformanceReviewInput,
  PerformanceCycleStatus,
  PerformanceGoalStatus,
  PerformanceReviewStatus,
} from "../types/performance.types.js";
import type { PerformanceAccess } from "../repository/performance.repository.js";

export class PerformanceServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "PerformanceServiceError";
    this.statusCode = statusCode;
  }
}

function handleError(error: unknown): never {
  if (error instanceof Error) {
    const statusMap: Record<string, number> = {
      PERFORMANCE_CYCLE_NOT_FOUND: 404,
      PERFORMANCE_CYCLE_NOT_ACTIVE: 409,
      INVALID_PERFORMANCE_CYCLE_TRANSITION: 409,
      PERFORMANCE_REVIEWS_NOT_FINALIZED: 409,
      NO_UPDATE_FIELDS: 400,
    };

    if (statusMap[error.message] !== undefined) {
      throw new PerformanceServiceError(
        error.message,
        statusMap[error.message]
      );
    }

    if (error.message.includes("duplicate key")) {
      throw new PerformanceServiceError(
        "A record with the same unique information already exists.",
        409
      );
    }
  }

  throw error;
}

async function execute<T>(callback: () => Promise<T>): Promise<T> {
  try {
    return await callback();
  } catch (error) {
    handleError(error);
  }
}

// =========================================================
// CYCLES
// =========================================================

export const createPerformanceCycle = (
  input: CreatePerformanceCycleInput,
  userId: string
) =>
  execute(() => repository.createPerformanceCycle(input, userId));

export const getPerformanceCycles = (
  page: number,
  limit: number,
  status?: PerformanceCycleStatus,
  search?: string
) =>
  execute(() =>
    repository.findPerformanceCycles(page, limit, status, search)
  );

export const getPerformanceCycleById = (id: string) =>
  execute(async () => {
    const result = await repository.findPerformanceCycleById(id);

    if (!result) {
      throw new PerformanceServiceError(
        "PERFORMANCE_CYCLE_NOT_FOUND",
        404
      );
    }

    return result;
  });

export const updatePerformanceCycleStatus = (
  id: string,
  status: PerformanceCycleStatus
) =>
  execute(() => repository.updatePerformanceCycleStatus(id, status));

// =========================================================
// GOALS
// =========================================================

export const createPerformanceGoal = (
  input: CreatePerformanceGoalInput,
  employeeId: string,
  userId: string
) =>
  execute(() =>
    repository.createPerformanceGoal(input, employeeId, userId)
  );

export const getPerformanceGoals = (
  page: number,
  limit: number,
  filters: {
    cycle_id?: string;
    employee_id?: string;
    status?: PerformanceGoalStatus;
  },
  access: PerformanceAccess
) =>
  execute(() =>
    repository.findPerformanceGoals(page, limit, filters, access)
  );

export const getPerformanceGoalById = (
  id: string,
  access: PerformanceAccess
) =>
  execute(async () => {
    const result = await repository.findPerformanceGoalById(id, access);

    if (!result) {
      throw new PerformanceServiceError(
        "PERFORMANCE_GOAL_NOT_FOUND_OR_ACCESS_DENIED",
        404
      );
    }

    return result;
  });

export const updatePerformanceGoal = (
  id: string,
  input: UpdatePerformanceGoalInput,
  access: PerformanceAccess
) =>
  execute(async () => {
    const result = await repository.updatePerformanceGoal(
      id,
      input,
      access
    );

    if (!result) {
      throw new PerformanceServiceError(
        "PERFORMANCE_GOAL_NOT_FOUND_OR_NOT_EDITABLE",
        404
      );
    }

    return result;
  });

export const getMyPerformanceGoals = (
  employeeId: string,
  page: number,
  limit: number
) =>
  execute(() =>
    repository.findMyPerformanceGoals(employeeId, page, limit)
  );

// =========================================================
// REVIEWS
// =========================================================

export const getPerformanceReviews = (
  page: number,
  limit: number,
  filters: {
    cycle_id?: string;
    employee_id?: string;
    status?: PerformanceReviewStatus;
  },
  access: PerformanceAccess
) =>
  execute(() =>
    repository.findPerformanceReviews(page, limit, filters, access)
  );

export const getPerformanceReviewById = (
  id: string,
  access: PerformanceAccess
) =>
  execute(async () => {
    const result = await repository.findPerformanceReviewById(id, access);

    if (!result) {
      throw new PerformanceServiceError(
        "PERFORMANCE_REVIEW_NOT_FOUND_OR_ACCESS_DENIED",
        404
      );
    }

    return result;
  });

export const submitSelfAssessment = (
  reviewId: string,
  employeeId: string,
  input: SubmitSelfAssessmentInput
) =>
  execute(async () => {
    const result = await repository.submitSelfAssessment(
      reviewId,
      employeeId,
      input
    );

    if (!result) {
      throw new PerformanceServiceError(
        "REVIEW_NOT_FOUND_OR_SELF_ASSESSMENT_NOT_ALLOWED",
        409
      );
    }

    return result;
  });

export const submitManagerAssessment = (
  reviewId: string,
  managerEmployeeId: string,
  input: SubmitManagerAssessmentInput
) =>
  execute(async () => {
    const result = await repository.submitManagerAssessment(
      reviewId,
      managerEmployeeId,
      input
    );

    if (!result) {
      throw new PerformanceServiceError(
        "REVIEW_NOT_FOUND_OR_MANAGER_ACCESS_DENIED_OR_INVALID_STATUS",
        409
      );
    }

    return result;
  });

export const finalizePerformanceReview = (
  reviewId: string,
  userId: string,
  input: FinalizePerformanceReviewInput
) =>
  execute(async () => {
    const result = await repository.finalizePerformanceReview(
      reviewId,
      userId,
      input
    );

    if (!result) {
      throw new PerformanceServiceError(
        "REVIEW_NOT_FOUND_OR_NOT_READY_FOR_FINALIZATION",
        409
      );
    }

    return result;
  });

export const getMyPerformanceReviews = (
  employeeId: string,
  page: number,
  limit: number
) =>
  execute(() =>
    repository.findMyPerformanceReviews(employeeId, page, limit)
  );