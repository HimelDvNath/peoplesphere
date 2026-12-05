
import { Router } from "express";

import {
  createHolidayController,
  getHolidaysController,
  getHolidayByIdController,
  updateHolidayController,
  deleteHolidayController,
  getWeeklyOffDaysController,
  updateWeeklyOffDayController,
  getCalendarEventsController,
  getCalendarDateController,
} from "../modules/holidays/controller/holiday.controller.js";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);

// Calendar
router.get(
  "/calendar",
  authorize("calendar.read"),
  getCalendarEventsController
);

router.get(
  "/calendar/date",
  authorize("calendar.read"),
  getCalendarDateController
);

// Holidays
router.post(
  "/",
  authorize("holiday.create"),
  createHolidayController
);

router.get(
  "/",
  authorize("holiday.read"),
  getHolidaysController
);

router.get(
  "/:id",
  authorize("holiday.read"),
  getHolidayByIdController
);

router.patch(
  "/:id",
  authorize("holiday.update"),
  updateHolidayController
);

router.delete(
  "/:id",
  authorize("holiday.delete"),
  deleteHolidayController
);

// Weekly off days
router.get(
  "/weekly-off-days",
  authorize("weekly_off.read"),
  getWeeklyOffDaysController
);

router.put(
  "/weekly-off-days",
  authorize("weekly_off.update"),
  updateWeeklyOffDayController
);

export default router;
