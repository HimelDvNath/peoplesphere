import { Router, type RequestHandler } from "express";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

import {
  createRequisitionController,
  getRequisitionsController,
  getRequisitionByIdController,
  submitRequisitionController,
  approveRequisitionController,
  rejectRequisitionController,
  openRequisitionController,
  closeRequisitionController,
  createCandidateController,
  getCandidatesController,
  getCandidateByIdController,
  createApplicationController,
  getApplicationsController,
  getApplicationByIdController,
  updateApplicationStatusController,
  createInterviewController,
  getInterviewsByApplicationController,
  submitInterviewFeedbackController,
  createJobOfferController,
  updateJobOfferStatusController,
  convertAcceptedOfferController,
} from "../modules/recruitment/controller/recruitment.controller.js";

const router = Router();

const requireHrRole: RequestHandler = (req, res, next) => {
  const roles = req.auth?.roles ?? [];

  const allowed = roles.some((role) =>
    ["SUPER_ADMIN", "HR_ADMIN", "HR"].includes(role)
  );

  if (!allowed) {
    res.status(403).json({
      success: false,
      message: "Only HR or authorized administrators can perform this action.",
    });
    return;
  }

  next();
};

const requireInterviewRole: RequestHandler = (req, res, next) => {
  const roles = req.auth?.roles ?? [];

  const allowed = roles.some((role) =>
    ["SUPER_ADMIN", "HR_ADMIN", "HR", "MANAGER"].includes(role)
  );

  if (!allowed) {
    res.status(403).json({
      success: false,
      message: "You are not authorized to participate in interviews.",
    });
    return;
  }

  next();
};

router.use(authenticate);

// Requisitions
router.post(
  "/requisitions",
  authorize("recruitment.manage_requisitions"),
  requireHrRole,
  createRequisitionController
);

router.get(
  "/requisitions",
  authorize("recruitment.read"),
  getRequisitionsController
);

router.get(
  "/requisitions/:id",
  authorize("recruitment.read"),
  getRequisitionByIdController
);

router.patch(
  "/requisitions/:id/submit",
  authorize("recruitment.manage_requisitions"),
  requireHrRole,
  submitRequisitionController
);

router.patch(
  "/requisitions/:id/approve",
  authorize("recruitment.approve_requisitions"),
  requireHrRole,
  approveRequisitionController
);

router.patch(
  "/requisitions/:id/reject",
  authorize("recruitment.approve_requisitions"),
  requireHrRole,
  rejectRequisitionController
);

router.patch(
  "/requisitions/:id/open",
  authorize("recruitment.manage_requisitions"),
  requireHrRole,
  openRequisitionController
);

router.patch(
  "/requisitions/:id/close",
  authorize("recruitment.manage_requisitions"),
  requireHrRole,
  closeRequisitionController
);

// Candidates
router.post(
  "/candidates",
  authorize("recruitment.manage_candidates"),
  requireHrRole,
  createCandidateController
);

router.get(
  "/candidates",
  authorize("recruitment.read"),
  getCandidatesController
);

router.get(
  "/candidates/:id",
  authorize("recruitment.read"),
  getCandidateByIdController
);

// Applications
router.post(
  "/applications",
  authorize("recruitment.manage_applications"),
  requireHrRole,
  createApplicationController
);

router.get(
  "/applications",
  authorize("recruitment.read"),
  getApplicationsController
);

router.get(
  "/applications/:id",
  authorize("recruitment.read"),
  getApplicationByIdController
);

router.patch(
  "/applications/:id/status",
  authorize("recruitment.manage_applications"),
  requireHrRole,
  updateApplicationStatusController
);

// Interviews
router.post(
  "/interviews",
  authorize("recruitment.manage_interviews"),
  requireInterviewRole,
  createInterviewController
);

router.get(
  "/applications/:id/interviews",
  authorize("recruitment.read"),
  getInterviewsByApplicationController
);

router.post(
  "/interviews/:id/feedback",
  authorize("recruitment.manage_interviews"),
  requireInterviewRole,
  submitInterviewFeedbackController
);

// Offers
router.post(
  "/offers",
  authorize("recruitment.manage_offers"),
  requireHrRole,
  createJobOfferController
);

router.patch(
  "/offers/:id/status",
  authorize("recruitment.manage_offers"),
  requireHrRole,
  updateJobOfferStatusController
);

router.post(
  "/offers/:id/convert",
  authorize("recruitment.manage_offers"),
  requireHrRole,
  convertAcceptedOfferController
);

export default router;
