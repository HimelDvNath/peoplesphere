import {
  createDepartment as createDepartmentRepository,
  deleteDepartment as deleteDepartmentRepository,
  findDepartmentByCode,
  findDepartmentById,
  findDepartmentByName,
  findDepartments,
  hasJobPositions,
  updateDepartment as updateDepartmentRepository,
  updateDepartmentStatus as updateDepartmentStatusRepository,
} from "../repository/department.repository.js";

import type {
  CreateDepartmentInput,
  DepartmentListFilters,
  UpdateDepartmentInput,
} from "../types/department.types.js";

export class DepartmentServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "DepartmentServiceError";
  }
}

export async function getDepartments(
  filters: DepartmentListFilters,
) {
  return findDepartments(filters);
}

export async function getDepartmentById(id: string) {
  const department = await findDepartmentById(id);

  if (!department) {
    throw new DepartmentServiceError(
      "Department not found",
      404,
    );
  }

  return department;
}

export async function addDepartment(
  input: CreateDepartmentInput,
) {
  const existingCode = await findDepartmentByCode(input.code);

  if (existingCode) {
    throw new DepartmentServiceError(
      "Department code already exists",
      409,
    );
  }

  const existingName = await findDepartmentByName(input.name);

  if (existingName) {
    throw new DepartmentServiceError(
      "Department name already exists",
      409,
    );
  }

  try {
    return await createDepartmentRepository(input);
  } catch (error) {
    const dbError = error as { code?: string };

    if (dbError.code === "23505") {
      throw new DepartmentServiceError(
        "Department code already exists",
        409,
      );
    }

    throw error;
  }
}

export async function editDepartment(
  id: string,
  input: UpdateDepartmentInput,
) {
  await getDepartmentById(id);

  if (input.code !== undefined) {
    const existingCode = await findDepartmentByCode(input.code);

    if (existingCode && existingCode.id !== id) {
      throw new DepartmentServiceError(
        "Department code already exists",
        409,
      );
    }
  }

  if (input.name !== undefined) {
    const existingName = await findDepartmentByName(
      input.name,
      id,
    );

    if (existingName) {
      throw new DepartmentServiceError(
        "Department name already exists",
        409,
      );
    }
  }

  try {
    const department = await updateDepartmentRepository(
      id,
      input,
    );

    if (!department) {
      throw new DepartmentServiceError(
        "Department not found",
        404,
      );
    }

    return department;
  } catch (error) {
    if (error instanceof DepartmentServiceError) {
      throw error;
    }

    const dbError = error as { code?: string };

    if (dbError.code === "23505") {
      throw new DepartmentServiceError(
        "Department code already exists",
        409,
      );
    }

    throw error;
  }
}

export async function changeDepartmentStatus(
  id: string,
  isActive: boolean,
) {
  await getDepartmentById(id);

  const department = await updateDepartmentStatusRepository(
    id,
    isActive,
  );

  if (!department) {
    throw new DepartmentServiceError(
      "Department not found",
      404,
    );
  }

  return department;
}

export async function removeDepartment(id: string) {
  await getDepartmentById(id);

  const hasPositions = await hasJobPositions(id);

  if (hasPositions) {
    throw new DepartmentServiceError(
      "Cannot delete department because job positions are assigned to it. Deactivate it instead.",
      409,
    );
  }

  try {
    const deleted = await deleteDepartmentRepository(id);

    if (!deleted) {
      throw new DepartmentServiceError(
        "Department not found",
        404,
      );
    }

    return true;
  } catch (error) {
    if (error instanceof DepartmentServiceError) {
      throw error;
    }

    const dbError = error as { code?: string };

    if (dbError.code === "23503") {
      throw new DepartmentServiceError(
        "Department is being used by another record and cannot be deleted",
        409,
      );
    }

    throw error;
  }
}