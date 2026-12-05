import { Router, type RequestHandler } from "express";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

import {
    createPerformanceCycleController,
    getPerformanceCyclesController,
    getPerformanceCycleByIdController,
    updatePerformanceCycleStatusController,
    createPerformanceGoalController,
    getPerformanceGoalsController,
    getPerformanceGoalByIdController,
    updatePerformanceGoalController,
    getMyPerformanceGoalsController,
    getPerformanceReviewsController,
    getPerformanceReviewByIdController,
    submitSelfAssessmentController,
    submitManagerAssessmentController,
    finalizePerformanceReviewController,
    getMyPerformanceReviewsController,
} from "../modules/performance/controller/performance.controller.js";

const router = Router();

const requireHrRole: RequestHandler = (req, res, next) => {
    const roles = req.auth?.roles ?? [];

    const allowed = roles.some((role) =>
        ["SUPER_ADMIN", "HR_ADMIN", "HR"].includes(role),
    );

    if (!allowed) {
        res.status(403).json({
            success: false,
            message:
                "Only HR or authorized administrators can perform this action.",
        });
        return;
    }

    next();
};

const requireManagerOrHr: RequestHandler = (req, res, next) => {
    const roles = req.auth?.roles ?? [];

    const allowed = roles.some((role) =>
        ["SUPER_ADMIN", "HR_ADMIN", "HR", "MANAGER"].includes(role),
    );

    if (!allowed) {
        res.status(403).json({
            success: false,
            message: "You are not authorized to perform manager assessments.",
        });
        return;
    }

    next();
};

router.use(authenticate);

// =========================================================
// PERFORMANCE CYCLES
// =========================================================

router.post(
    "/cycles",
    authorize("performance.manage_cycles"),
    requireHrRole,
    createPerformanceCycleController,
);

router.get(
    "/cycles",
    authorize("performance.read"),
    getPerformanceCyclesController,
);

router.get(
    "/cycles/:id",
    authorize("performance.read"),
    getPerformanceCycleByIdController,
);

router.patch(
    "/cycles/:id/status",
    authorize("performance.manage_cycles"),
    requireHrRole,
    updatePerformanceCycleStatusController,
);

// =========================================================
// PERFORMANCE GOALS
// =========================================================

router.post(
    "/goals",
    authorize("performance.manage_goals"),
    createPerformanceGoalController,
);

router.get(
    "/goals",
    authorize("performance.read"),
    getPerformanceGoalsController,
);

router.get(
    "/goals/:id",
    authorize("performance.read"),
    getPerformanceGoalByIdController,
);

router.patch(
    "/goals/:id",
    authorize("performance.manage_goals"),
    updatePerformanceGoalController,
);

router.get(
    "/me/goals",
    authorize("performance.read"),
    getMyPerformanceGoalsController,
);

// =========================================================
// PERFORMANCE REVIEWS
// =========================================================

router.get(
    "/reviews",
    authorize("performance.read"),
    getPerformanceReviewsController,
);

router.get(
    "/reviews/:id",
    authorize("performance.read"),
    getPerformanceReviewByIdController,
);

router.post(
    "/reviews/:id/self-assessment",
    authorize("performance.submit_self_assessment"),
    submitSelfAssessmentController,
);

router.post(
    "/reviews/:id/manager-assessment",
    authorize("performance.submit_manager_assessment"),
    requireManagerOrHr,
    submitManagerAssessmentController,
);

router.post(
    "/reviews/:id/finalize",
    authorize("performance.finalize_reviews"),
    requireHrRole,
    finalizePerformanceReviewController,
);

router.get(
    "/me/reviews",
    authorize("performance.read"),
    getMyPerformanceReviewsController,
);

export default router;
