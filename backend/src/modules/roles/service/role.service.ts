
import {
  createRole,
  deleteRole,
  findRoleById,
  findRoleByName,
  findRoles,
  updateRole,
} from "../repository/role.repository.js";

import type {
  CreateRoleInput,
  RoleListFilters,
  UpdateRoleInput,
} from "../types/role.types.js";

export class RoleServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "RoleServiceError";
  }
}

export async function getRoles(filters: RoleListFilters) {
  return findRoles(filters);
}

export async function getRoleById(roleId: string) {
  const role = await findRoleById(roleId);

  if (!role) {
    throw new RoleServiceError("Role not found", 404);
  }

  return role;
}

export async function createRoleRecord(input: CreateRoleInput) {
  const existing = await findRoleByName(input.name);

  if (existing) {
    throw new RoleServiceError("Role name already exists", 409);
  }

  let roleId: string;

  try {
    roleId = await createRole(input);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new RoleServiceError("Role name already exists", 409);
    }

    throw error;
  }

  const role = await findRoleById(roleId);

  if (!role) {
    throw new RoleServiceError("Role creation failed", 500);
  }

  return role;
}

export async function updateRoleRecord(
  roleId: string,
  input: UpdateRoleInput,
) {
  const currentRole = await findRoleById(roleId);

  if (!currentRole) {
    throw new RoleServiceError("Role not found", 404);
  }

  if (input.name && input.name !== currentRole.name) {
    const existing = await findRoleByName(input.name);

    if (existing) {
      throw new RoleServiceError("Role name already exists", 409);
    }

    if (currentRole.is_system_role) {
      throw new RoleServiceError(
        "System role name cannot be changed",
        403,
      );
    }
  }

  try {
    await updateRole(roleId, input);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new RoleServiceError("Role name already exists", 409);
    }

    throw error;
  }

  return getRoleById(roleId);
}

export async function removeRole(roleId: string) {
  const result = await deleteRole(roleId);

  switch (result) {
    case "NOT_FOUND":
      throw new RoleServiceError("Role not found", 404);

    case "SYSTEM_ROLE":
      throw new RoleServiceError(
        "System roles cannot be deleted",
        403,
      );

    case "ROLE_IN_USE":
      throw new RoleServiceError(
        "Role is assigned to users and cannot be deleted",
        409,
      );

    case "DELETED":
      return { message: "Role deleted successfully" };
  }
}
