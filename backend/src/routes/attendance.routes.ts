import { Router } from "express";

import {
    createAttendancePunchController,
    getAttendancePunchByIdController,
    getAttendancePunchesController,
    getMyLatestAttendancePunchController,
} from "../modules/attendance/controller/attendance.controller.js";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

const router = Router();

// All attendance endpoints require authentication.
router.use(authenticate);

// ---------------------------------------------------------
// Employee attendance punch
// ---------------------------------------------------------

router.post(
    "/punch",
    authorize("attendance.punch"),
    createAttendancePunchController,
);

// ---------------------------------------------------------
// Logged-in employee's latest punch
// ---------------------------------------------------------

router.get(
    "/me/latest",
    authorize("attendance.read"),
    getMyLatestAttendancePunchController,
);

// ---------------------------------------------------------
// Attendance punch list
// ---------------------------------------------------------

router.get(
    "/punches",
    authorize("attendance.read"),
    getAttendancePunchesController,
);

// ---------------------------------------------------------
// Attendance punch details
// ---------------------------------------------------------

router.get(
    "/punches/:id",
    authorize("attendance.read"),
    getAttendancePunchByIdController,
);

export default router;
