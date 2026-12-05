
import { Router } from "express";

import {
  getAuditLogsController,
  getAuditLogByIdController,
} from "../modules/audit-logs/controller/audit-log.controller.js";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);
router.use(authorize("audit_log.read"));

router.get("/", getAuditLogsController);

router.get("/:id", getAuditLogByIdController);

export default router;
