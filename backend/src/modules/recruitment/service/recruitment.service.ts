import * as repository from "../repository/recruitment.repository.js";
import type {
  CreateRequisitionInput,
  CreateCandidateInput,
  CreateApplicationInput,
  UpdateApplicationStatusInput,
  CreateInterviewInput,
  SubmitInterviewFeedbackInput,
  CreateJobOfferInput,
  ConvertAcceptedOfferInput,
} from "../types/recruitment.types.js";

export class RecruitmentServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "RecruitmentServiceError";
    this.statusCode = statusCode;
  }
}

function handleRepositoryError(error: unknown): never {
  if (error instanceof Error) {
    const code = error.message;

    const statusMap: Record<string, number> = {
      REQUISITION_NOT_FOUND: 404,
      REQUISITION_NOT_OPEN: 409,
      CANDIDATE_NOT_FOUND: 404,
      CANDIDATE_NOT_ACTIVE: 409,
      APPLICATION_NOT_FOUND: 404,
      APPLICATION_NOT_SELECTED: 409,
      APPLICATION_NOT_ELIGIBLE_FOR_INTERVIEW: 409,
      INTERVIEW_NOT_FOUND: 404,
      INTERVIEW_NOT_COMPLETED: 409,
      INTERVIEWER_NOT_FOUND: 404,
      OFFER_NOT_FOUND: 404,
      INVALID_APPLICATION_STATUS_TRANSITION: 409,
      INVALID_OFFER_STATUS_TRANSITION: 409,
      OFFER_NOT_ACCEPTED: 409,
      EMPLOYEE_CREATE_FAILED: 500,
      USER_CREATE_FAILED: 500,
      EMPLOYEE_ROLE_NOT_FOUND: 500,
    };

    if (code in statusMap) {
      throw new RecruitmentServiceError(code, statusMap[code]);
    }

    if (code.includes("duplicate key")) {
      throw new RecruitmentServiceError(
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
    handleRepositoryError(error);
  }
}

// Requisitions
export const createRequisition = (
  input: CreateRequisitionInput,
  userId: string
) =>
  execute(() => repository.createRequisition(input, userId));

export const getRequisitions = (
  page: number,
  limit: number,
  status?: string,
  search?: string
) =>
  execute(() => repository.findRequisitions(page, limit, status, search));

export const getRequisitionById = (id: string) =>
  execute(async () => {
    const result = await repository.findRequisitionById(id);
    if (!result) {
      throw new RecruitmentServiceError("REQUISITION_NOT_FOUND", 404);
    }
    return result;
  });

export const submitRequisition = (id: string) =>
  execute(async () => {
    const result = await repository.submitRequisition(id);
    if (!result) {
      throw new RecruitmentServiceError(
        "REQUISITION_NOT_FOUND_OR_INVALID_STATUS",
        409
      );
    }
    return result;
  });

export const reviewRequisition = (
  id: string,
  userId: string,
  decision: "APPROVED" | "REJECTED"
) =>
  execute(async () => {
    const result = await repository.reviewRequisition(id, userId, decision);
    if (!result) {
      throw new RecruitmentServiceError(
        "REQUISITION_NOT_FOUND_OR_NOT_PENDING",
        409
      );
    }
    return result;
  });

export const openRequisition = (id: string) =>
  execute(async () => {
    const result = await repository.openRequisition(id);
    if (!result) {
      throw new RecruitmentServiceError(
        "REQUISITION_NOT_FOUND_OR_NOT_APPROVED_OR_CLOSING_DATE_PASSED",
        409
      );
    }
    return result;
  });

export const closeRequisition = (id: string) =>
  execute(async () => {
    const result = await repository.closeRequisition(id);
    if (!result) {
      throw new RecruitmentServiceError(
        "REQUISITION_NOT_FOUND_OR_INVALID_STATUS",
        409
      );
    }
    return result;
  });

// Candidates
export const createCandidate = (input: CreateCandidateInput) =>
  execute(() => repository.createCandidate(input));

export const getCandidates = (
  page: number,
  limit: number,
  search?: string
) =>
  execute(() => repository.findCandidates(page, limit, search));

export const getCandidateById = (id: string) =>
  execute(async () => {
    const result = await repository.findCandidateById(id);
    if (!result) {
      throw new RecruitmentServiceError("CANDIDATE_NOT_FOUND", 404);
    }
    return result;
  });

// Applications
export const createApplication = (input: CreateApplicationInput) =>
  execute(() => repository.createApplication(input));

export const getApplications = (
  page: number,
  limit: number,
  status?: string,
  search?: string
) =>
  execute(() => repository.findApplications(page, limit, status, search));

export const getApplicationById = (id: string) =>
  execute(async () => {
    const result = await repository.findApplicationById(id);
    if (!result) {
      throw new RecruitmentServiceError("APPLICATION_NOT_FOUND", 404);
    }
    return result;
  });

export const updateApplicationStatus = (
  id: string,
  input: UpdateApplicationStatusInput
) =>
  execute(() => repository.updateApplicationStatus(id, input));

// Interviews
export const createInterview = (
  input: CreateInterviewInput,
  userId: string
) =>
  execute(() => repository.createInterview(input, userId));

export const getInterviewsByApplication = (applicationId: string) =>
  execute(() => repository.findInterviewsByApplication(applicationId));

export const submitInterviewFeedback = (
  interviewId: string,
  employeeId: string,
  input: SubmitInterviewFeedbackInput
) =>
  execute(() =>
    repository.submitInterviewFeedback(interviewId, employeeId, input)
  );

// Offers
export const createJobOffer = (
  input: CreateJobOfferInput,
  userId: string
) =>
  execute(() => repository.createJobOffer(input, userId));

export const updateJobOfferStatus = (
  id: string,
  status: "SENT" | "ACCEPTED" | "REJECTED" | "WITHDRAWN"
) =>
  execute(() => repository.updateJobOfferStatus(id, status));

export const convertAcceptedOfferToEmployee = (
  id: string,
  input: ConvertAcceptedOfferInput,
) => execute(() => repository.convertAcceptedOfferToEmployee(id, input));
