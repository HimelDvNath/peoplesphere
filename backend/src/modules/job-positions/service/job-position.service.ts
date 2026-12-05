import {
    createJobPosition,
    deleteJobPosition,
    findJobPositionByCode,
    findJobPositionById,
    findJobPositions,
    hasJobPositionReferences,
    isActiveDepartment,
    isActiveDesignation,
    isActiveReportingPosition,
    updateJobPosition,
    updateJobPositionStatus,
} from "../repository/job-position.repository.js";

import type {
    CreateJobPositionInput,
    JobPositionListFilters,
    UpdateJobPositionInput,
} from "../types/job-position.types.js";

export class JobPositionServiceError extends Error {
    constructor(
        message: string,
        public readonly statusCode: number,
    ) {
        super(message);
        this.name = "JobPositionServiceError";
    }
}

async function validateReferences(
  input: {
    department_id?: string | undefined;
    designation_id?: string | undefined;
    reports_to_position_id?: string | null | undefined;
  },
  currentPositionId?: string,
): Promise<void> {
    if (
        input.department_id &&
        !(await isActiveDepartment(input.department_id))
    ) {
        throw new JobPositionServiceError(
            "Department not found or inactive",
            400,
        );
    }

    if (
        input.designation_id &&
        !(await isActiveDesignation(input.designation_id))
    ) {
        throw new JobPositionServiceError(
            "Designation not found or inactive",
            400,
        );
    }

    if (input.reports_to_position_id) {
        if (input.reports_to_position_id === currentPositionId) {
            throw new JobPositionServiceError(
                "A position cannot report to itself",
                400,
            );
        }

        const valid = await isActiveReportingPosition(
            input.reports_to_position_id,
            currentPositionId,
        );

        if (!valid) {
            throw new JobPositionServiceError(
                "Reporting position not found or inactive",
                400,
            );
        }
    }
}

export async function createJobPositionRecord(input: CreateJobPositionInput) {
    await validateReferences(input);

    const existing = await findJobPositionByCode(input.position_code);

    if (existing) {
        throw new JobPositionServiceError("Position code already exists", 409);
    }

    return createJobPosition(input);
}

export async function getJobPositions(filters: JobPositionListFilters) {
    return findJobPositions(filters);
}

export async function getJobPositionById(id: string) {
    const position = await findJobPositionById(id);

    if (!position) {
        throw new JobPositionServiceError("Job position not found", 404);
    }

    return position;
}

export async function updateJobPositionRecord(
    id: string,
    input: UpdateJobPositionInput,
) {
    await getJobPositionById(id);

    await validateReferences(input, id);

    if (input.position_code) {
        const existing = await findJobPositionByCode(input.position_code);

        if (existing && existing.id !== id) {
            throw new JobPositionServiceError(
                "Position code already exists",
                409,
            );
        }
    }

    const updated = await updateJobPosition(id, input);

    if (!updated) {
        throw new JobPositionServiceError("Job position not found", 404);
    }

    return updated;
}

export async function changeJobPositionStatus(id: string, isActive: boolean) {
    await getJobPositionById(id);

    const updated = await updateJobPositionStatus(id, isActive);

    if (!updated) {
        throw new JobPositionServiceError("Job position not found", 404);
    }

    return updated;
}

export async function removeJobPosition(id: string) {
    await getJobPositionById(id);

    const hasReferences = await hasJobPositionReferences(id);

    if (hasReferences) {
        throw new JobPositionServiceError(
            "Cannot delete job position because it is referenced by employee employment records or other positions",
            409,
        );
    }

    const deleted = await deleteJobPosition(id);

    if (!deleted) {
        throw new JobPositionServiceError("Job position not found", 404);
    }
}
