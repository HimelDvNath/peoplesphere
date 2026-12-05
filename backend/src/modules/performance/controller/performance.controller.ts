import type { RequestHandler, Response } from "express";
import * as service from "../service/performance.service.js";
import { PerformanceServiceError } from "../service/performance.service.js";
import {
  createPerformanceCycleSchema,
  updatePerformanceCycleStatusSchema,
  createPerformanceGoalSchema,
  updatePerformanceGoalSchema,
  submitSelfAssessmentSchema,
  submitManagerAssessmentSchema,
  finalizePerformanceReviewSchema,
  performanceCycleListQuerySchema,
  performanceGoalListQuerySchema,
  performanceReviewListQuerySchema,
} from "../../../global/validation/performance.validation.js";
import type { PerformanceAccess } from "../repository/performance.repository.js";

function sendError(res: Response, error: unknown): void {
  if (error instanceof PerformanceServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
}

function getId(value: string | string[] | undefined): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function getAccess(req: Parameters<RequestHandler>[0]): PerformanceAccess {
  const roles = req.auth?.roles ?? [];

  if (
    roles.some((role) =>
      ["SUPER_ADMIN", "HR_ADMIN", "HR"].includes(role)
    )
  ) {
    return {
      scope: "ALL",
      employee_id: req.auth!.employee_id,
    };
  }

  if (roles.includes("MANAGER")) {
    return {
      scope: "TEAM",
      employee_id: req.auth!.employee_id,
    };
  }

  return {
    scope: "SELF",
    employee_id: req.auth!.employee_id,
  };
}

// =========================================================
// PERFORMANCE CYCLES
// =========================================================

export const createPerformanceCycleController: RequestHandler = async (
  req,
  res
) => {
  const parsed = createPerformanceCycleSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.createPerformanceCycle(
      parsed.data,
      req.auth!.user_id
    );

    res.status(201).json({
      success: true,
      message: "Performance cycle created successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getPerformanceCyclesController: RequestHandler = async (
  req,
  res
) => {
  const parsed = performanceCycleListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid query parameters.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.getPerformanceCycles(
      parsed.data.page,
      parsed.data.limit,
      parsed.data.status,
      parsed.data.search
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getPerformanceCycleByIdController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({
      success: false,
      message: "Invalid performance cycle ID.",
    });
    return;
  }

  try {
    const result = await service.getPerformanceCycleById(id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    sendError(res, error);
  }
};

export const updatePerformanceCycleStatusController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({
      success: false,
      message: "Invalid performance cycle ID.",
    });
    return;
  }

  const parsed = updatePerformanceCycleStatusSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.updatePerformanceCycleStatus(
      id,
      parsed.data.status
    );

    res.status(200).json({
      success: true,
      message: "Performance cycle status updated.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

// =========================================================
// PERFORMANCE GOALS
// =========================================================

export const createPerformanceGoalController: RequestHandler = async (
  req,
  res
) => {
  const parsed = createPerformanceGoalSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.createPerformanceGoal(
      parsed.data,
      req.auth!.employee_id,
      req.auth!.user_id
    );

    res.status(201).json({
      success: true,
      message: "Performance goal created successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getPerformanceGoalsController: RequestHandler = async (
  req,
  res
) => {
  const parsed = performanceGoalListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid query parameters.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const filters = {
      ...(parsed.data.cycle_id !== undefined
        ? { cycle_id: parsed.data.cycle_id }
        : {}),
      ...(parsed.data.employee_id !== undefined
        ? { employee_id: parsed.data.employee_id }
        : {}),
      ...(parsed.data.status !== undefined
        ? { status: parsed.data.status }
        : {}),
    };

    const result = await service.getPerformanceGoals(
      parsed.data.page,
      parsed.data.limit,
      filters,
      getAccess(req)
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getPerformanceGoalByIdController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({
      success: false,
      message: "Invalid performance goal ID.",
    });
    return;
  }

  try {
    const result = await service.getPerformanceGoalById(id, getAccess(req));
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    sendError(res, error);
  }
};

export const updatePerformanceGoalController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({
      success: false,
      message: "Invalid performance goal ID.",
    });
    return;
  }

  const parsed = updatePerformanceGoalSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.updatePerformanceGoal(
      id,
      parsed.data,
      getAccess(req)
    );

    res.status(200).json({
      success: true,
      message: "Performance goal updated successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getMyPerformanceGoalsController: RequestHandler = async (
  req,
  res
) => {
  const parsed = performanceGoalListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid query parameters.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.getMyPerformanceGoals(
      req.auth!.employee_id,
      parsed.data.page,
      parsed.data.limit
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

// =========================================================
// PERFORMANCE REVIEWS
// =========================================================

export const getPerformanceReviewsController: RequestHandler = async (
  req,
  res
) => {
  const parsed = performanceReviewListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid query parameters.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const filters = {
      ...(parsed.data.cycle_id !== undefined
        ? { cycle_id: parsed.data.cycle_id }
        : {}),
      ...(parsed.data.employee_id !== undefined
        ? { employee_id: parsed.data.employee_id }
        : {}),
      ...(parsed.data.status !== undefined
        ? { status: parsed.data.status }
        : {}),
    };

    const result = await service.getPerformanceReviews(
      parsed.data.page,
      parsed.data.limit,
      filters,
      getAccess(req)
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getPerformanceReviewByIdController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({
      success: false,
      message: "Invalid performance review ID.",
    });
    return;
  }

  try {
    const result = await service.getPerformanceReviewById(
      id,
      getAccess(req)
    );

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    sendError(res, error);
  }
};

export const submitSelfAssessmentController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({
      success: false,
      message: "Invalid performance review ID.",
    });
    return;
  }

  const parsed = submitSelfAssessmentSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.submitSelfAssessment(
      id,
      req.auth!.employee_id,
      parsed.data
    );

    res.status(200).json({
      success: true,
      message: "Self-assessment submitted successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const submitManagerAssessmentController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({
      success: false,
      message: "Invalid performance review ID.",
    });
    return;
  }

  const parsed = submitManagerAssessmentSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.submitManagerAssessment(
      id,
      req.auth!.employee_id,
      parsed.data
    );

    res.status(200).json({
      success: true,
      message: "Manager assessment submitted successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const finalizePerformanceReviewController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({
      success: false,
      message: "Invalid performance review ID.",
    });
    return;
  }

  const parsed = finalizePerformanceReviewSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.finalizePerformanceReview(
      id,
      req.auth!.user_id,
      parsed.data
    );

    res.status(200).json({
      success: true,
      message: "Performance review finalized successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getMyPerformanceReviewsController: RequestHandler = async (
  req,
  res
) => {
  const parsed = performanceReviewListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid query parameters.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.getMyPerformanceReviews(
      req.auth!.employee_id,
      parsed.data.page,
      parsed.data.limit
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    sendError(res, error);
  }
};