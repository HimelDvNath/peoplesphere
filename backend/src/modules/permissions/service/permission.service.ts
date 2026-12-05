
import {
  addRolePermission,
  createPermission,
  deletePermission,
  findPermissionById,
  findPermissionByName,
  findPermissions,
  findRolePermissions,
  removeRolePermission,
  replaceRolePermissions,
  updatePermission,
} from "../repository/permission.repository.js";

import type {
  CreatePermissionInput,
  PermissionListFilters,
  UpdatePermissionInput,
} from "../types/permission.types.js";

export class PermissionServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "PermissionServiceError";
  }
}

function mapDatabaseError(error: unknown): never {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  ) {
    throw new PermissionServiceError(
      "Permission name already exists",
      409,
    );
  }

  throw error;
}

export async function getPermissions(
  filters: PermissionListFilters,
) {
  return findPermissions(filters);
}

export async function getPermissionById(permissionId: string) {
  const permission = await findPermissionById(permissionId);

  if (!permission) {
    throw new PermissionServiceError("Permission not found", 404);
  }

  return permission;
}

export async function createPermissionRecord(
  input: CreatePermissionInput,
) {
  const existing = await findPermissionByName(input.name);

  if (existing) {
    throw new PermissionServiceError(
      "Permission name already exists",
      409,
    );
  }

  let permissionId: string;

  try {
    permissionId = await createPermission(input);
  } catch (error) {
    mapDatabaseError(error);
  }

  const permission = await findPermissionById(permissionId);

  if (!permission) {
    throw new PermissionServiceError(
      "Permission creation failed",
      500,
    );
  }

  return permission;
}

export async function updatePermissionRecord(
  permissionId: string,
  input: UpdatePermissionInput,
) {
  const currentPermission = await findPermissionById(permissionId);

  if (!currentPermission) {
    throw new PermissionServiceError("Permission not found", 404);
  }

  if (
    input.name &&
    input.name.toLowerCase() !== currentPermission.name.toLowerCase()
  ) {
    const existing = await findPermissionByName(input.name);

    if (existing) {
      throw new PermissionServiceError(
        "Permission name already exists",
        409,
      );
    }
  }

  try {
    await updatePermission(permissionId, input);
  } catch (error) {
    mapDatabaseError(error);
  }

  return getPermissionById(permissionId);
}

export async function removePermission(permissionId: string) {
  const result = await deletePermission(permissionId);

  if (result === "NOT_FOUND") {
    throw new PermissionServiceError("Permission not found", 404);
  }

  if (result === "IN_USE") {
    throw new PermissionServiceError(
      "Permission is assigned to one or more roles and cannot be deleted",
      409,
    );
  }

  return { message: "Permission deleted successfully" };
}

export async function getPermissionsByRole(roleId: string) {
  const permissions = await findRolePermissions(roleId);

  if (permissions === null) {
    throw new PermissionServiceError("Role not found", 404);
  }

  return permissions;
}

export async function replacePermissionsForRole(
  roleId: string,
  permissionIds: string[],
) {
  const result = await replaceRolePermissions(roleId, permissionIds);

  if (result === "ROLE_NOT_FOUND") {
    throw new PermissionServiceError("Role not found", 404);
  }

  if (result === "INVALID_PERMISSION_IDS") {
    throw new PermissionServiceError(
      "One or more permission IDs are invalid",
      400,
    );
  }

  return {
    message: "Role permissions updated successfully",
    data: await getPermissionsByRole(roleId),
  };
}

export async function assignPermissionToRole(
  roleId: string,
  permissionId: string,
) {
  const result = await addRolePermission(roleId, permissionId);

  if (result === "ROLE_NOT_FOUND") {
    throw new PermissionServiceError("Role not found", 404);
  }

  if (result === "PERMISSION_NOT_FOUND") {
    throw new PermissionServiceError("Permission not found", 404);
  }

  return {
    message: "Permission assigned to role successfully",
  };
}

export async function unassignPermissionFromRole(
  roleId: string,
  permissionId: string,
) {
  const result = await removeRolePermission(roleId, permissionId);

  if (result === "ROLE_NOT_FOUND") {
    throw new PermissionServiceError("Role not found", 404);
  }

  if (result === "PERMISSION_NOT_FOUND") {
    throw new PermissionServiceError("Permission not found", 404);
  }

  if (result === "NOT_ASSIGNED") {
    throw new PermissionServiceError(
      "Permission is not assigned to this role",
      404,
    );
  }

  return {
    message: "Permission removed from role successfully",
  };
}
