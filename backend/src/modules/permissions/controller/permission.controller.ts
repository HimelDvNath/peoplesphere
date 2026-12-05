
import type { RequestHandler } from "express";

import {
  createPermissionSchema,
  permissionListQuerySchema,
  replaceRolePermissionsSchema,
  updatePermissionSchema,
} from "../../../global/validation/permission.validation.js";

import {
  assignPermissionToRole,
  createPermissionRecord,
  getPermissionById,
  getPermissions,
  getPermissionsByRole,
  PermissionServiceError,
  removePermission,
  replacePermissionsForRole,
  unassignPermissionFromRole,
  updatePermissionRecord,
} from "../service/permission.service.js";

function getId(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function handleError(
  error: unknown,
  res: Parameters<RequestHandler>[1],
): void {
  if (error instanceof PermissionServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}

export const createPermissionController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const parsed = createPermissionSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const permission = await createPermissionRecord(parsed.data);

    res.status(201).json({
      success: true,
      message: "Permission created successfully",
      data: permission,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const getPermissionsController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const parsed = permissionListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const result = await getPermissions(parsed.data);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const getPermissionByIdController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const permission = await getPermissionById(
      getId(req.params.id),
    );

    res.status(200).json({
      success: true,
      data: permission,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const updatePermissionController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const parsed = updatePermissionSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const permission = await updatePermissionRecord(
      getId(req.params.id),
      parsed.data,
    );

    res.status(200).json({
      success: true,
      message: "Permission updated successfully",
      data: permission,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const deletePermissionController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const result = await removePermission(getId(req.params.id));

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const getRolePermissionsController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const permissions = await getPermissionsByRole(
      getId(req.params.roleId),
    );

    res.status(200).json({
      success: true,
      data: permissions,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const replaceRolePermissionsController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = replaceRolePermissionsSchema.safeParse(
        req.body,
      );

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const result = await replacePermissionsForRole(
        getId(req.params.roleId),
        parsed.data.permission_ids,
      );

      res.status(200).json({
        success: true,
        ...result,
      });
    } catch (error) {
      handleError(error, res);
    }
  };

export const assignRolePermissionController: RequestHandler =
  async (req, res) => {
    try {
      const permissionId = getId(req.params.permissionId);

      const result = await assignPermissionToRole(
        getId(req.params.roleId),
        permissionId,
      );

      res.status(200).json({
        success: true,
        ...result,
      });
    } catch (error) {
      handleError(error, res);
    }
  };

export const removeRolePermissionController: RequestHandler =
  async (req, res) => {
    try {
      const result = await unassignPermissionFromRole(
        getId(req.params.roleId),
        getId(req.params.permissionId),
      );

      res.status(200).json({
        success: true,
        ...result,
      });
    } catch (error) {
      handleError(error, res);
    }
  };
