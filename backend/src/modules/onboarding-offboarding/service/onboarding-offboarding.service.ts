
import { z } from "zod";
import {
  onboardingFiltersSchema,
  createOnboardingSchema,
  createOnboardingTaskSchema,
  exitRequestFiltersSchema,
  createExitRequestSchema,
  approveExitSchema,
  createClearanceSchema,
  rejectExitSchema,
} from "../../../global/validation/onboarding-offboarding.validation.js";
import * as repository from "../repository/onboarding-offboarding.repository.js";
import type {
  AuthActor,
  OnboardingFilters,
  ExitRequestFilters,
} from "../types/onboarding-offboarding.types.js";

const privilegedRoles = ["SUPER_ADMIN", "HR_ADMIN", "HR"];

function fail(message: string, statusCode: number): never {
  throw Object.assign(new Error(message), { statusCode });
}

function isPrivileged(actor: AuthActor): boolean {
  return actor.roles.some((role) => privilegedRoles.includes(role));
}

function validateId(id: string): void {
  if (!z.string().uuid().safeParse(id).success) {
    fail("Invalid ID", 400);
  }
}

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);

  if (!result.success) {
    fail(result.error.issues[0]?.message ?? "Invalid input", 400);
  }

  return result.data;
}

function ensureEmployee(actor: AuthActor): string {
  if (!actor.employee_id) {
    fail("Employee profile is required", 403);
  }

  return actor.employee_id;
}

async function ensureOnboardingAccess(id: string, actor: AuthActor) {
  const record = await repository.findOnboardingById(id);

  if (!record) fail("Onboarding record not found", 404);

  if (isPrivileged(actor)) return record;

  if (actor.roles.includes("EMPLOYEE")) {
    if (record.employee_id !== actor.employee_id) {
      fail("You are not allowed to access this onboarding record", 403);
    }
    return record;
  }

  if (actor.roles.includes("MANAGER") && actor.employee_id) {
    const result = await repository.findOnboardings(
      { page: 1, limit: 100, employee_id: record.employee_id } as OnboardingFilters,
      actor,
    );

    if (result.data.length === 0) {
      fail("You are not allowed to access this onboarding record", 403);
    }

    return record;
  }

  fail("You are not allowed to access this onboarding record", 403);
}

async function ensureExitAccess(id: string, actor: AuthActor) {
  const record = await repository.findExitRequestById(id);

  if (!record) fail("Exit request not found", 404);

  if (isPrivileged(actor)) return record;

  if (actor.roles.includes("EMPLOYEE")) {
    if (record.employee_id !== actor.employee_id) {
      fail("You are not allowed to access this exit request", 403);
    }
    return record;
  }

  if (actor.roles.includes("MANAGER") && actor.employee_id) {
    const result = await repository.findExitRequests(
      { page: 1, limit: 100, employee_id: record.employee_id } as ExitRequestFilters,
      actor,
    );

    if (result.data.length === 0) {
      fail("You are not allowed to access this exit request", 403);
    }

    return record;
  }

  fail("You are not allowed to access this exit request", 403);
}

// ONBOARDING
export async function createOnboarding(input: unknown, actor: AuthActor) {
  if (!isPrivileged(actor)) fail("HR access required", 403);

  const data = parse(createOnboardingSchema, input);

  return repository.createOnboarding(data, actor);
}

export async function getOnboardings(input: unknown, actor: AuthActor) {
  const filters = parse(onboardingFiltersSchema, input);

  return repository.findOnboardings(filters, actor);
}

export async function getOnboardingById(id: string, actor: AuthActor) {
  validateId(id);
  const record = await ensureOnboardingAccess(id, actor);
  const tasks = await repository.findOnboardingTasks(id);

  return { ...record, tasks };
}

export async function addOnboardingTask(
  onboardingId: string,
  input: unknown,
  actor: AuthActor,
) {
  validateId(onboardingId);
  if (!isPrivileged(actor)) fail("HR access required", 403);

  const record = await repository.findOnboardingById(onboardingId);

  if (!record) fail("Onboarding record not found", 404);
  if (record.status !== "IN_PROGRESS") {
    fail("Tasks can only be added to an in-progress onboarding", 400);
  }

  const data = parse(createOnboardingTaskSchema, input);

  return repository.createOnboardingTask(onboardingId, data, actor);
}

export async function completeOnboardingTask(
  taskId: string,
  actor: AuthActor,
) {
  validateId(taskId);
  const employeeId = ensureEmployee(actor);

  const task = await repository.completeOnboardingTask(taskId, employeeId);

  if (!task) {
    fail("Task not found, not assigned to you, or not pending", 404);
  }

  return task;
}

export async function verifyOnboardingTask(
  taskId: string,
  actor: AuthActor,
) {
  validateId(taskId);
  if (!isPrivileged(actor)) fail("HR access required", 403);

  const task = await repository.verifyOnboardingTask(taskId, actor.user_id);

  if (!task) fail("Task not found or not completed", 404);

  return task;
}

// OFFBOARDING
export async function createExitRequest(input: unknown, actor: AuthActor) {
  const data = parse(createExitRequestSchema, input);

  let employeeId: string;

  if (isPrivileged(actor)) {
    if (!data.employee_id) {
      fail("employee_id is required when HR creates an exit request", 400);
    }
    employeeId = data.employee_id;
  } else {
    employeeId = ensureEmployee(actor);

    if (data.employee_id && data.employee_id !== employeeId) {
      fail("You can only submit your own exit request", 403);
    }
  }

  const existing = await repository.findExitRequests(
    { employee_id: employeeId, page: 1, limit: 100 },
    { ...actor, roles: ["EMPLOYEE"] },
  );

  if (existing.data.some((item) =>
    ["PENDING", "APPROVED"].includes(item.status),
  )) {
    fail("An active exit request already exists for this employee", 409);
  }

  return repository.createExitRequest(data, employeeId, actor);
}

export async function getExitRequests(input: unknown, actor: AuthActor) {
  const filters = parse(exitRequestFiltersSchema, input);

  return repository.findExitRequests(filters, actor);
}

export async function getExitRequestById(id: string, actor: AuthActor) {
  validateId(id);
  const record = await ensureExitAccess(id, actor);
  const clearances = await repository.findExitClearances(id);

  return { ...record, clearances };
}

export async function approveExitRequest(
  id: string,
  input: unknown,
  actor: AuthActor,
) {
  validateId(id);
  if (!isPrivileged(actor)) fail("HR access required", 403);

  const data = parse(approveExitSchema, input);
  const result = await repository.approveExitRequest(id, data, actor.user_id);

  if (!result) fail("Exit request not found or not pending", 404);

  return result;
}

export async function rejectExitRequest(
  id: string,
  input: unknown,
  actor: AuthActor,
) {
  validateId(id);
  if (!isPrivileged(actor)) fail("HR access required", 403);

  const data = parse(rejectExitSchema, input);
  const result = await repository.rejectExitRequest(
    id,
    data.hr_remarks,
    actor.user_id,
  );

  if (!result) fail("Exit request not found or not pending", 404);

  return result;
}

export async function addExitClearance(
  id: string,
  input: unknown,
  actor: AuthActor,
) {
  validateId(id);
  if (!isPrivileged(actor)) fail("HR access required", 403);

  const request = await repository.findExitRequestById(id);

  if (!request) fail("Exit request not found", 404);
  if (request.status !== "APPROVED") {
    fail("Clearances can only be added after exit approval", 400);
  }

  const data = parse(createClearanceSchema, input);

  return repository.createExitClearance(id, data, actor);
}

export async function completeExitClearance(
  clearanceId: string,
  actor: AuthActor,
) {
  validateId(clearanceId);
  if (!isPrivileged(actor)) fail("HR access required", 403);

  const result = await repository.completeExitClearance(
    clearanceId,
    actor.user_id,
  );

  if (!result) fail("Clearance not found or not pending", 404);

  return result;
}

export async function finalizeExitRequest(
  id: string,
  actor: AuthActor,
) {
  validateId(id);
  if (!isPrivileged(actor)) fail("HR access required", 403);

  const request = await repository.findExitRequestById(id);

  if (!request) fail("Exit request not found", 404);

  const employmentStatus =
    request.exit_type === "TERMINATION" ? "TERMINATED" : "RESIGNED";

  const result = await repository.finalizeExitRequest(
    id,
    actor.user_id,
    employmentStatus,
  );

  if (!result) fail("Exit request is not approved", 400);

  return result;
}
