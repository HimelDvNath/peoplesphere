import {
  createDesignation as createDesignationRepository,
  deleteDesignation as deleteDesignationRepository,
  findDesignationByCode,
  findDesignationById,
  findDesignationByName,
  findDesignations,
  hasJobPositions,
  updateDesignation as updateDesignationRepository,
  updateDesignationStatus as updateDesignationStatusRepository,
} from "../repository/designation.repository.js";

import type {
  CreateDesignationInput,
  DesignationListFilters,
  UpdateDesignationInput,
} from "../types/designation.types.js";

export class DesignationServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "DesignationServiceError";
  }
}

export async function getDesignations(
  filters: DesignationListFilters,
) {
  return findDesignations(filters);
}

export async function getDesignationById(id: string) {
  const designation = await findDesignationById(id);

  if (!designation) {
    throw new DesignationServiceError(
      "Designation not found",
      404,
    );
  }

  return designation;
}

export async function addDesignation(
  input: CreateDesignationInput,
) {
  const existingCode = await findDesignationByCode(input.code);

  if (existingCode) {
    throw new DesignationServiceError(
      "Designation code already exists",
      409,
    );
  }

  const existingName = await findDesignationByName(input.name);

  if (existingName) {
    throw new DesignationServiceError(
      "Designation name already exists",
      409,
    );
  }

  try {
    return await createDesignationRepository(input);
  } catch (error) {
    const dbError = error as { code?: string };

    if (dbError.code === "23505") {
      throw new DesignationServiceError(
        "Designation code or name already exists",
        409,
      );
    }

    throw error;
  }
}

export async function editDesignation(
  id: string,
  input: UpdateDesignationInput,
) {
  await getDesignationById(id);

  if (input.code !== undefined) {
    const existingCode = await findDesignationByCode(input.code);

    if (existingCode && existingCode.id !== id) {
      throw new DesignationServiceError(
        "Designation code already exists",
        409,
      );
    }
  }

  if (input.name !== undefined) {
    const existingName = await findDesignationByName(
      input.name,
      id,
    );

    if (existingName) {
      throw new DesignationServiceError(
        "Designation name already exists",
        409,
      );
    }
  }

  try {
    const designation = await updateDesignationRepository(
      id,
      input,
    );

    if (!designation) {
      throw new DesignationServiceError(
        "Designation not found",
        404,
      );
    }

    return designation;
  } catch (error) {
    if (error instanceof DesignationServiceError) {
      throw error;
    }

    const dbError = error as { code?: string };

    if (dbError.code === "23505") {
      throw new DesignationServiceError(
        "Designation code or name already exists",
        409,
      );
    }

    throw error;
  }
}

export async function changeDesignationStatus(
  id: string,
  isActive: boolean,
) {
  await getDesignationById(id);

  const designation = await updateDesignationStatusRepository(
    id,
    isActive,
  );

  if (!designation) {
    throw new DesignationServiceError(
      "Designation not found",
      404,
    );
  }

  return designation;
}

export async function removeDesignation(id: string) {
  await getDesignationById(id);

  const hasPositions = await hasJobPositions(id);

  if (hasPositions) {
    throw new DesignationServiceError(
      "Cannot delete designation because job positions are assigned to it. Deactivate it instead.",
      409,
    );
  }

  try {
    const deleted = await deleteDesignationRepository(id);

    if (!deleted) {
      throw new DesignationServiceError(
        "Designation not found",
        404,
      );
    }

    return true;
  } catch (error) {
    if (error instanceof DesignationServiceError) {
      throw error;
    }

    const dbError = error as { code?: string };

    if (dbError.code === "23503") {
      throw new DesignationServiceError(
        "Designation is being used by another record and cannot be deleted",
        409,
      );
    }

    throw error;
  }
}