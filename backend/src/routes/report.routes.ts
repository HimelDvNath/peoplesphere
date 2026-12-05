
import { Router } from "express";

import {
  getEmployeeHeadcountReportController,
  getEmployeeDirectoryReportController,
  getDepartmentEmployeeReportController,
  getMonthlyJoiningReportController,
} from "../modules/reports/controller/report.controller.js";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);

router.use(authorize("report.read"));

router.get(
  "/employees/headcount",
  getEmployeeHeadcountReportController
);

router.get(
  "/employees/directory",
  getEmployeeDirectoryReportController
);

router.get(
  "/employees/departments",
  getDepartmentEmployeeReportController
);

router.get(
  "/employees/monthly-joiners",
  getMonthlyJoiningReportController
);

export default router;
