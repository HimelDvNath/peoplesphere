import type { RequestHandler } from "express";
import * as service from "../service/recruitment.service.js";
import {
  createRequisitionSchema,
  createCandidateSchema,
  createApplicationSchema,
  updateApplicationStatusSchema,
  createInterviewSchema,
  submitInterviewFeedbackSchema,
  createJobOfferSchema,
  convertAcceptedOfferSchema,
  recruitmentListQuerySchema,
} from "../../../global/validation/recruitment.validation.js";
import { RecruitmentServiceError } from "../service/recruitment.service.js";

function sendError(res: Parameters<RequestHandler>[1], error: unknown) {
  if (error instanceof RecruitmentServiceError) {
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

// =========================================================
// REQUISITIONS
// =========================================================

export const createRequisitionController: RequestHandler = async (
  req,
  res
) => {
  const parsed = createRequisitionSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.createRequisition(
      parsed.data,
      req.auth!.user_id
    );

    res.status(201).json({
      success: true,
      message: "Job requisition created successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getRequisitionsController: RequestHandler = async (
  req,
  res
) => {
  const parsed = recruitmentListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid query parameters.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.getRequisitions(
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

export const getRequisitionByIdController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({ success: false, message: "Invalid requisition ID." });
    return;
  }

  try {
    const result = await service.getRequisitionById(id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    sendError(res, error);
  }
};

export const submitRequisitionController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({ success: false, message: "Invalid requisition ID." });
    return;
  }

  try {
    const result = await service.submitRequisition(id);
    res.status(200).json({
      success: true,
      message: "Requisition submitted for approval.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const approveRequisitionController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({ success: false, message: "Invalid requisition ID." });
    return;
  }

  try {
    const result = await service.reviewRequisition(
      id,
      req.auth!.user_id,
      "APPROVED"
    );

    res.status(200).json({
      success: true,
      message: "Requisition approved.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const rejectRequisitionController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({ success: false, message: "Invalid requisition ID." });
    return;
  }

  try {
    const result = await service.reviewRequisition(
      id,
      req.auth!.user_id,
      "REJECTED"
    );

    res.status(200).json({
      success: true,
      message: "Requisition rejected.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const openRequisitionController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({ success: false, message: "Invalid requisition ID." });
    return;
  }

  try {
    const result = await service.openRequisition(id);
    res.status(200).json({
      success: true,
      message: "Vacancy opened successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const closeRequisitionController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({ success: false, message: "Invalid requisition ID." });
    return;
  }

  try {
    const result = await service.closeRequisition(id);
    res.status(200).json({
      success: true,
      message: "Requisition closed successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

// =========================================================
// CANDIDATES
// =========================================================

export const createCandidateController: RequestHandler = async (
  req,
  res
) => {
  const parsed = createCandidateSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.createCandidate(parsed.data);
    res.status(201).json({
      success: true,
      message: "Candidate created successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getCandidatesController: RequestHandler = async (
  req,
  res
) => {
  const parsed = recruitmentListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid query parameters.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.getCandidates(
      parsed.data.page,
      parsed.data.limit,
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

export const getCandidateByIdController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({ success: false, message: "Invalid candidate ID." });
    return;
  }

  try {
    const result = await service.getCandidateById(id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    sendError(res, error);
  }
};

// =========================================================
// APPLICATIONS
// =========================================================

export const createApplicationController: RequestHandler = async (
  req,
  res
) => {
  const parsed = createApplicationSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.createApplication(parsed.data);
    res.status(201).json({
      success: true,
      message: "Job application created successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getApplicationsController: RequestHandler = async (
  req,
  res
) => {
  const parsed = recruitmentListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid query parameters.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.getApplications(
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

export const getApplicationByIdController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({ success: false, message: "Invalid application ID." });
    return;
  }

  try {
    const result = await service.getApplicationById(id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    sendError(res, error);
  }
};

export const updateApplicationStatusController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({ success: false, message: "Invalid application ID." });
    return;
  }

  const parsed = updateApplicationStatusSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.updateApplicationStatus(id, parsed.data);
    res.status(200).json({
      success: true,
      message: "Application status updated.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

// =========================================================
// INTERVIEWS
// =========================================================

export const createInterviewController: RequestHandler = async (
  req,
  res
) => {
  const parsed = createInterviewSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.createInterview(
      parsed.data,
      req.auth!.user_id
    );

    res.status(201).json({
      success: true,
      message: "Interview scheduled successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getInterviewsByApplicationController: RequestHandler = async (
  req,
  res
) => {
  const applicationId = getId(req.params.id);

  if (!applicationId) {
    res.status(400).json({ success: false, message: "Invalid application ID." });
    return;
  }

  try {
    const result = await service.getInterviewsByApplication(applicationId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    sendError(res, error);
  }
};

export const submitInterviewFeedbackController: RequestHandler = async (
  req,
  res
) => {
  const interviewId = getId(req.params.id);

  if (!interviewId) {
    res.status(400).json({ success: false, message: "Invalid interview ID." });
    return;
  }

  const parsed = submitInterviewFeedbackSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.submitInterviewFeedback(
      interviewId,
      req.auth!.employee_id,
      parsed.data
    );

    res.status(201).json({
      success: true,
      message: "Interview feedback submitted.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

// =========================================================
// OFFERS
// =========================================================

export const createJobOfferController: RequestHandler = async (
  req,
  res
) => {
  const parsed = createJobOfferSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await service.createJobOffer(
      parsed.data,
      req.auth!.user_id
    );

    res.status(201).json({
      success: true,
      message: "Job offer created successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const updateJobOfferStatusController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);

  if (!id) {
    res.status(400).json({ success: false, message: "Invalid offer ID." });
    return;
  }

  const status = req.body?.status;

  if (
    !["SENT", "ACCEPTED", "REJECTED", "WITHDRAWN"].includes(status)
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid offer status.",
    });
    return;
  }

  try {
    const result = await service.updateJobOfferStatus(
      id,
      status as "SENT" | "ACCEPTED" | "REJECTED" | "WITHDRAWN"
    );

    res.status(200).json({
      success: true,
      message: "Job offer status updated.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const convertAcceptedOfferController: RequestHandler = async (
  req,
  res
) => {
  const id = getId(req.params.id);
  const parsed = convertAcceptedOfferSchema.safeParse(req.body);

  if (!id || !parsed.success) {
    res.status(400).json({
      success: false,
      message: "Valid offer ID and phone are required.",
      ...(parsed.success ? {} : { errors: parsed.error.flatten() }),
    });
    return;
  }

  try {
    const result = await service.convertAcceptedOfferToEmployee(id, parsed.data);
    res.status(201).json({
      success: true,
      message: "Accepted offer converted to employee successfully.",
      data: result,
    });
  } catch (error) {
    sendError(res, error);
  }
};
