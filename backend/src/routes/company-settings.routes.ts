
import { Router } from "express";
import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

import {
  getCompanySettingsController,
  getCompanySettingByKeyController,
  updateCompanySettingController,
} from "../modules/company-settings/controller/company-settings.controller.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  authorize("company_settings.read"),
  getCompanySettingsController,
);

router.get(
  "/:key",
  authorize("company_settings.read"),
  getCompanySettingByKeyController,
);

router.put(
  "/:key",
  authorize("company_settings.update"),
  updateCompanySettingController,
);

export default router;
