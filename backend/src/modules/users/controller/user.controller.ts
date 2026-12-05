
import type { RequestHandler } from "express";

import {
  createUserSchema,
  resetUserPasswordSchema,
  updateUserRolesSchema,
  updateUsernameSchema,
  updateUserStatusSchema,
  userListQuerySchema,
} from "../../../global/validation/user.validation.js";

import {
  changeUserAccountStatus,
  changeUsername,
  changeUserRoles,
  createUserAccount,
  getUserByEmployeeId,
  getUserById,
  getUsers,
  getUserSessionList,
  resetUserPassword,
  revokeSession,
  UserServiceError,
} from "../service/user.service.js";

const handleError = (
  error: unknown,
  res: Parameters<RequestHandler>[1],
) => {
  if (error instanceof UserServiceError) {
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
};

const getId = (value: string | string[] | undefined): string =>
  Array.isArray(value) ? value[0] ?? "" : value ?? "";

export const createUserController: RequestHandler = async (
  req,
  res,
) => {
  const parsed = createUserSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const user = await createUserAccount(parsed.data);

    res.status(201).json({
      success: true,
      message: "User account created successfully",
      data: user,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const getUsersController: RequestHandler = async (
  req,
  res,
) => {
  const parsed = userListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid query parameters",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await getUsers(parsed.data);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const getUserByIdController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const user = await getUserById(getId(req.params.id));

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const getUserByEmployeeIdController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const user = await getUserByEmployeeId(
      getId(req.params.employeeId),
    );

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const updateUsernameController: RequestHandler = async (
  req,
  res,
) => {
  const parsed = updateUsernameSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const user = await changeUsername(
      getId(req.params.id),
      parsed.data.username,
    );

    res.status(200).json({
      success: true,
      message: "Username updated successfully",
      data: user,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const updateUserStatusController: RequestHandler = async (
  req,
  res,
) => {
  const parsed = updateUserStatusSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const user = await changeUserAccountStatus(
      getId(req.params.id),
      parsed.data.account_status,
    );

    res.status(200).json({
      success: true,
      message: "User account status updated successfully",
      data: user,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const resetUserPasswordController: RequestHandler = async (
  req,
  res,
) => {
  const parsed = resetUserPasswordSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const result = await resetUserPassword(
      getId(req.params.id),
      parsed.data.new_password,
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const updateUserRolesController: RequestHandler = async (
  req,
  res,
) => {
  const parsed = updateUserRolesSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const user = await changeUserRoles(
      getId(req.params.id),
      parsed.data.role_ids,
      req.auth?.roles ?? [],
    );

    res.status(200).json({
      success: true,
      message: "User roles updated successfully",
      data: user,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const getUserSessionsController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const sessions = await getUserSessionList(
      getId(req.params.id),
    );

    res.status(200).json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const revokeUserSessionController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const result = await revokeSession(
      getId(req.params.id),
      getId(req.params.sessionId),
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    handleError(error, res);
  }
};
