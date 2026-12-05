
import type { Request, RequestHandler } from "express";
import * as service from "../service/onboarding-offboarding.service.js";

function getActor(req: Request) {
  if (!req.auth) {
    throw Object.assign(new Error("Authentication required"), {
      statusCode: 401,
    });
  }

  return req.auth;
}

function getParam(req: Request, key: string): string {
  const value = req.params[key];

  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return "";
}

function handle(
  action: (req: Request) => Promise<unknown>,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const data = await action(req);

      res.status(200).json({
        success: true,
        message: "Request successful",
        data,
      });
    } catch (error) {
      next(error);
    }
  };
}

// ONBOARDING
export const createOnboardingController = handle((req) =>
  service.createOnboarding(req.body, getActor(req)),
);

export const getOnboardingsController = handle((req) =>
  service.getOnboardings(req.query, getActor(req)),
);

export const getOnboardingByIdController = handle((req) =>
  service.getOnboardingById(
    getParam(req, "id"),
    getActor(req),
  ),
);

export const addOnboardingTaskController = handle((req) =>
  service.addOnboardingTask(
    getParam(req, "id"),
    req.body,
    getActor(req),
  ),
);

export const completeOnboardingTaskController = handle((req) =>
  service.completeOnboardingTask(
    getParam(req, "taskId"),
    getActor(req),
  ),
);

export const verifyOnboardingTaskController = handle((req) =>
  service.verifyOnboardingTask(
    getParam(req, "taskId"),
    getActor(req),
  ),
);

// OFFBOARDING
export const createExitRequestController = handle((req) =>
  service.createExitRequest(req.body, getActor(req)),
);

export const getExitRequestsController = handle((req) =>
  service.getExitRequests(req.query, getActor(req)),
);

export const getExitRequestByIdController = handle((req) =>
  service.getExitRequestById(
    getParam(req, "id"),
    getActor(req),
  ),
);

export const approveExitRequestController = handle((req) =>
  service.approveExitRequest(
    getParam(req, "id"),
    req.body,
    getActor(req),
  ),
);

export const rejectExitRequestController = handle((req) =>
  service.rejectExitRequest(
    getParam(req, "id"),
    req.body,
    getActor(req),
  ),
);

export const addExitClearanceController = handle((req) =>
  service.addExitClearance(
    getParam(req, "id"),
    req.body,
    getActor(req),
  ),
);

export const completeExitClearanceController = handle((req) =>
  service.completeExitClearance(
    getParam(req, "clearanceId"),
    getActor(req),
  ),
);

export const finalizeExitRequestController = handle((req) =>
  service.finalizeExitRequest(
    getParam(req, "id"),
    getActor(req),
  ),
);
