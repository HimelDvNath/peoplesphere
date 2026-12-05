
import { Router } from "express";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

import {
  createRoleController,
  deleteRoleController,
  getRoleByIdController,
  getRolesController,
  updateRoleController,
} from "../modules/roles/controller/role.controller.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  authorize("role.create"),
  createRoleController,
);

router.get(
  "/",
  authorize("role.read"),
  getRolesController,
);

router.get(
  "/:id",
  authorize("role.read"),
  getRoleByIdController,
);

router.patch(
  "/:id",
  authorize("role.update"),
  updateRoleController,
);

router.delete(
  "/:id",
  authorize("role.delete"),
  deleteRoleController,
);

export default router;
