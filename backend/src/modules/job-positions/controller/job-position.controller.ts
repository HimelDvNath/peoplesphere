
import type { RequestHandler } from "express";

import {
  createJobPositionSchema,
  jobPositionListQuerySchema,
  updateJobPositionSchema,
  updateJobPositionStatusSchema,
} from "../../../global/validation/job-position.validation.js";

import {
  changeJobPositionStatus,
  createJobPositionRecord,
  getJobPositionById,
  getJobPositions,
  JobPositionServiceError,
  removeJobPosition,
  updateJobPositionRecord,
} from "../service/job-position.service.js";

const handleError = (
  error: unknown,
  res: Parameters<RequestHandler>[1],
) => {
  if (error instanceof JobPositionServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};

const getId = (value: string | string[] | undefined): string =>
  Array.isArray(value) ? value[0] ?? "" : value ?? "";

export const createJobPositionController: RequestHandler = async (
  req,
  res,
) => {
  const parsed = createJobPositionSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const position = await createJobPositionRecord(parsed.data);

    res.status(201).json({
      success: true,
      message: "Job position created successfully",
      data: position,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const getJobPositionsController: RequestHandler = async (
  req,
  res,
) => {
  const parsed = jobPositionListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid query parameters",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await getJobPositions(parsed.data);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const getJobPositionByIdController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const position = await getJobPositionById(getId(req.params.id));

    res.status(200).json({
      success: true,
      data: position,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const updateJobPositionController: RequestHandler = async (
  req,
  res,
) => {
  const parsed = updateJobPositionSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const position = await updateJobPositionRecord(
      getId(req.params.id),
      parsed.data,
    );

    res.status(200).json({
      success: true,
      message: "Job position updated successfully",
      data: position,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const updateJobPositionStatusController: RequestHandler = async (
  req,
  res,
) => {
  const parsed = updateJobPositionStatusSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const position = await changeJobPositionStatus(
      getId(req.params.id),
      parsed.data.is_active,
    );

    res.status(200).json({
      success: true,
      message: "Job position status updated successfully",
      data: position,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const deleteJobPositionController: RequestHandler = async (
  req,
  res,
) => {
  try {
    await removeJobPosition(getId(req.params.id));

    res.status(200).json({
      success: true,
      message: "Job position deleted successfully",
    });
  } catch (error) {
    handleError(error, res);
  }
};
