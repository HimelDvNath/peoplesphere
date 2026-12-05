
import { pool } from "../../../config/database.js";

import type {
  CreateAuditLogInput,
  AuditLogFilters,
} from "../types/audit-log.types.js";

export async function createAuditLog(
  input: CreateAuditLogInput
) {
  const result = await pool.query(
    `
      INSERT INTO audit_logs (
        actor_user_id,
        actor_username,
        actor_roles,
        action,
        module,
        entity_type,
        entity_id,
        description,
        before_data,
        after_data,
        metadata,
        ip_address,
        user_agent,
        request_id
      )
      VALUES (
        $1, $2, $3::jsonb, $4, $5, $6, $7, $8,
        $9::jsonb, $10::jsonb, $11::jsonb, $12, $13, $14
      )
      RETURNING *
    `,
    [
      input.actor_user_id ?? null,
      input.actor_username ?? null,
      JSON.stringify(input.actor_roles ?? []),
      input.action,
      input.module,
      input.entity_type ?? null,
      input.entity_id ?? null,
      input.description ?? null,
      input.before_data === undefined || input.before_data === null
        ? null
        : JSON.stringify(input.before_data),
      input.after_data === undefined || input.after_data === null
        ? null
        : JSON.stringify(input.after_data),
      JSON.stringify(input.metadata ?? {}),
      input.ip_address ?? null,
      input.user_agent ?? null,
      input.request_id ?? null,
    ]
  );

  return result.rows[0] ?? null;
}

export async function findAuditLogs(
  filters: AuditLogFilters
) {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (filters.actor_user_id) {
    values.push(filters.actor_user_id);
    conditions.push(
      `actor_user_id = $${values.length}`
    );
  }

  if (filters.action) {
    values.push(filters.action);
    conditions.push(
      `action = $${values.length}`
    );
  }

  if (filters.module) {
    values.push(filters.module);
    conditions.push(
      `module = $${values.length}`
    );
  }

  if (filters.entity_type) {
    values.push(filters.entity_type);
    conditions.push(
      `entity_type = $${values.length}`
    );
  }

  if (filters.entity_id) {
    values.push(filters.entity_id);
    conditions.push(
      `entity_id = $${values.length}`
    );
  }

  if (filters.from_date) {
    values.push(filters.from_date);
    conditions.push(
      `created_at >= $${values.length}::date`
    );
  }

  if (filters.to_date) {
    values.push(filters.to_date);
    conditions.push(
      `created_at < ($${values.length}::date + INTERVAL '1 day')`
    );
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const offset = (page - 1) * limit;

  const countResult = await pool.query(
    `
      SELECT COUNT(*)::int AS total
      FROM audit_logs
      ${whereClause}
    `,
    values
  );

  const dataResult = await pool.query(
    `
      SELECT
        id,
        actor_user_id,
        actor_username,
        actor_roles,
        action,
        module,
        entity_type,
        entity_id,
        description,
        before_data,
        after_data,
        metadata,
        ip_address,
        user_agent,
        request_id,
        created_at
      FROM audit_logs
      ${whereClause}
      ORDER BY created_at DESC, id DESC
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `,
    [...values, limit, offset]
  );

  const total = Number(countResult.rows[0]?.total ?? 0);

  return {
    data: dataResult.rows,
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  };
}

export async function findAuditLogById(id: string) {
  const result = await pool.query(
    `
      SELECT
        id,
        actor_user_id,
        actor_username,
        actor_roles,
        action,
        module,
        entity_type,
        entity_id,
        description,
        before_data,
        after_data,
        metadata,
        ip_address,
        user_agent,
        request_id,
        created_at
      FROM audit_logs
      WHERE id = $1
      LIMIT 1
    `,
    [id]
  );

  return result.rows[0] ?? null;
}
