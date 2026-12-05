
import { Router } from "express";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

import {
  assignRolePermissionController,
  createPermissionController,
  deletePermissionController,
  getPermissionByIdController,
  getPermissionsController,
  getRolePermissionsController,
  removeRolePermissionController,
  replaceRolePermissionsController,
  updatePermissionController,
} from "../modules/permissions/controller/permission.controller.js";

const router = Router();

router.use(authenticate);

// Permission CRUD

router.post(
  "/",
  authorize("permission.manage"),
  createPermissionController,
);

router.get(
  "/",
  authorize("permission.read"),
  getPermissionsController,
);

// Role permission management

router.get(
  "/roles/:roleId",
  authorize("permission.read"),
  getRolePermissionsController,
);

router.put(
  "/roles/:roleId",
  authorize("permission.assign"),
  replaceRolePermissionsController,
);

router.post(
  "/roles/:roleId/:permissionId",
  authorize("permission.assign"),
  assignRolePermissionController,
);

router.delete(
  "/roles/:roleId/:permissionId",
  authorize("permission.assign"),
  removeRolePermissionController,
);

// Individual permission routes

router.get(
  "/:id",
  authorize("permission.read"),
  getPermissionByIdController,
);

router.patch(
  "/:id",
  authorize("permission.manage"),
  updatePermissionController,
);

router.delete(
  "/:id",
  authorize("permission.manage"),
  deletePermissionController,
);

export default router;
