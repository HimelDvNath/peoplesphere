
import { hash } from "bcryptjs";

import {
  createUser,
  findUserByEmployeeId,
  findUserById,
  findUserSessions,
  findUsers,
  replaceUserRoles,
  resetPassword,
  revokeUserSession,
  updateAccountStatus,
  updateUsername,
} from "../repository/user.repository.js";

import type {
  AccountStatus,
  UserListFilters,
} from "../types/user.types.js";

export class UserServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "UserServiceError";
  }
}

function mapRepositoryError(error: unknown): never {
  if (error instanceof Error) {
    switch (error.message) {
      case "EMPLOYEE_NOT_FOUND":
        throw new UserServiceError("Employee not found", 404);

      case "EMPLOYEE_USER_EXISTS":
        throw new UserServiceError(
          "This employee already has a user account",
          409,
        );

      case "USERNAME_EXISTS":
        throw new UserServiceError("Username already exists", 409);

      case "EMPLOYEE_ROLE_NOT_FOUND":
        throw new UserServiceError(
          "Default EMPLOYEE role is not configured",
          500,
        );

      case "INVALID_ROLE_IDS":
        throw new UserServiceError(
          "One or more role IDs are invalid",
          400,
        );

      case "SUPER_ADMIN_ROLE_ASSIGNMENT_FORBIDDEN":
        throw new UserServiceError(
          "Only SUPER_ADMIN can assign the SUPER_ADMIN role",
          403,
        );

      case "USER_CREATE_FAILED":
        throw new UserServiceError("User creation failed", 500);
    }

    // PostgreSQL unique violation.
    if ("code" in error && error.code === "23505") {
      throw new UserServiceError(
        "Username or employee account already exists",
        409,
      );
    }
  }

  throw error;
}

export async function createUserAccount(input: {
  employee_id: string;
  username: string;
  password: string;
}) {
  const passwordHash = await hash(input.password, 12);

  let userId: string;

  try {
    userId = await createUser(
      input.employee_id,
      input.username,
      passwordHash,
    );
  } catch (error) {
    mapRepositoryError(error);
  }

  const user = await findUserById(userId);

  if (!user) {
    throw new UserServiceError(
      "Created user could not be retrieved",
      500,
    );
  }

  return user;
}

export async function getUsers(filters: UserListFilters) {
  return findUsers(filters);
}

export async function getUserById(id: string) {
  const user = await findUserById(id);

  if (!user) {
    throw new UserServiceError("User not found", 404);
  }

  return user;
}

export async function getUserByEmployeeId(employeeId: string) {
  const user = await findUserByEmployeeId(employeeId);

  if (!user) {
    throw new UserServiceError(
      "User account not found for this employee",
      404,
    );
  }

  return user;
}

export async function changeUsername(
  userId: string,
  username: string,
) {
  await getUserById(userId);

  try {
    const updated = await updateUsername(userId, username);

    if (!updated) {
      throw new UserServiceError("User not found", 404);
    }
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new UserServiceError("Username already exists", 409);
    }

    throw error;
  }

  return getUserById(userId);
}

export async function changeUserAccountStatus(
  userId: string,
  status: AccountStatus,
) {
  await getUserById(userId);

  const updated = await updateAccountStatus(userId, status);

  if (!updated) {
    throw new UserServiceError("User not found", 404);
  }

  return getUserById(userId);
}

export async function resetUserPassword(
  userId: string,
  newPassword: string,
) {
  await getUserById(userId);

  const passwordHash = await hash(newPassword, 12);

  const updated = await resetPassword(userId, passwordHash);

  if (!updated) {
    throw new UserServiceError("User not found", 404);
  }

  return {
    message: "Password reset successfully. User must change password at next login.",
  };
}

export async function changeUserRoles(
  userId: string,
  roleIds: string[],
  actorRoles: string[] = [],
) {
  await getUserById(userId);

  try {
    const updated = await replaceUserRoles(userId, roleIds, actorRoles);

    if (!updated) {
      throw new UserServiceError("User not found", 404);
    }
  } catch (error) {
    mapRepositoryError(error);
  }

  return getUserById(userId);
}

export async function getUserSessionList(userId: string) {
  await getUserById(userId);

  return findUserSessions(userId);
}

export async function revokeSession(
  userId: string,
  sessionId: string,
) {
  await getUserById(userId);

  const revoked = await revokeUserSession(userId, sessionId);

  if (!revoked) {
    throw new UserServiceError(
      "Active session not found",
      404,
    );
  }

  return {
    message: "User session revoked successfully",
  };
}
