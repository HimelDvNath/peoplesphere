
import * as auditLogRepository from "../repository/audit-log.repository.js";

import type {
  CreateAuditLogInput,
  AuditLogFilters,
} from "../types/audit-log.types.js";

export class AuditLogServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = "AuditLogServiceError";
  }
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function createAuditLog(
  input: CreateAuditLogInput
) {
  if (
    input.actor_user_id &&
    !UUID_REGEX.test(input.actor_user_id)
  ) {
    throw new AuditLogServiceError(
      "Invalid actor user ID",
      400
    );
  }

  if (!input.action.trim()) {
    throw new AuditLogServiceError(
      "Audit action is required",
      400
    );
  }

  if (!input.module.trim()) {
    throw new AuditLogServiceError(
      "Audit module is required",
      400
    );
  }

  return auditLogRepository.createAuditLog(input);
}

export async function getAuditLogs(
  filters: AuditLogFilters
) {
  return auditLogRepository.findAuditLogs(filters);
}

export async function getAuditLogById(id: string) {
  if (!UUID_REGEX.test(id)) {
    throw new AuditLogServiceError(
      "Invalid audit log ID",
      400
    );
  }

  const auditLog =
    await auditLogRepository.findAuditLogById(id);

  if (!auditLog) {
    throw new AuditLogServiceError(
      "Audit log not found",
      404
    );
  }

  return auditLog;
}
