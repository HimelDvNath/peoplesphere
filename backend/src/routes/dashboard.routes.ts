
import { Router } from "express";

import {
  getDashboardSummaryController,
} from "../modules/dashboard/controller/dashboard.controller.js";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  authorize("dashboard.read"),
  getDashboardSummaryController
);

export default router;
