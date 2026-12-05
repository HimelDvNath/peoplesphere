
import type { RequestHandler } from "express";

import {
  createRoleSchema,
  roleListQuerySchema,
  updateRoleSchema,
} from "../../../global/validation/role.validation.js";

import {
  createRoleRecord,
  getRoleById,
  getRoles,
  removeRole,
  RoleServiceError,
  updateRoleRecord,
} from "../service/role.service.js";

function getId(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function handleError(
  error: unknown,
  res: Parameters<RequestHandler>[1],
): void {
  if (error instanceof RoleServiceError) {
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

export const createRoleController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const parsed = createRoleSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const role = await createRoleRecord(parsed.data);

    res.status(201).json({
      success: true,
      message: "Role created successfully",
      data: role,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const getRolesController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const parsed = roleListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const result = await getRoles(parsed.data);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const getRoleByIdController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const role = await getRoleById(getId(req.params.id));

    res.status(200).json({
      success: true,
      data: role,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const updateRoleController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const parsed = updateRoleSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const role = await updateRoleRecord(
      getId(req.params.id),
      parsed.data,
    );

    res.status(200).json({
      success: true,
      message: "Role updated successfully",
      data: role,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const deleteRoleController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const result = await removeRole(getId(req.params.id));

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    handleError(error, res);
  }
};
