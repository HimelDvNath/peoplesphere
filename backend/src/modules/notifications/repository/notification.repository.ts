
import { pool } from "../../../config/database.js";

import type {
  CreateNotificationInput,
  NotificationFilters,
} from "../types/notification.types.js";

export async function createNotification(
  input: CreateNotificationInput,
  actorUserId: string | null
) {
  const result = await pool.query(
    `
      INSERT INTO notifications (
        recipient_user_id,
        actor_user_id,
        title,
        message,
        notification_type,
        action_url,
        metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
      RETURNING *
    `,
    [
      input.recipient_user_id,
      actorUserId,
      input.title,
      input.message,
      input.notification_type ?? "GENERAL",
      input.action_url ?? null,
      JSON.stringify(input.metadata ?? {}),
    ]
  );

  return result.rows[0] ?? null;
}

export async function findNotifications(
  userId: string,
  filters: NotificationFilters
) {
  const conditions: string[] = [
    "recipient_user_id = $1",
  ];

  const values: unknown[] = [userId];

  if (filters.is_read !== undefined) {
    conditions.push(
      filters.is_read
        ? "read_at IS NOT NULL"
        : "read_at IS NULL"
    );
  }

  if (filters.notification_type) {
    values.push(filters.notification_type);
    conditions.push(
      `notification_type = $${values.length}`
    );
  }

  const whereClause = `WHERE ${conditions.join(" AND ")}`;

  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const offset = (page - 1) * limit;

  const countResult = await pool.query(
    `
      SELECT COUNT(*)::int AS total
      FROM notifications
      ${whereClause}
    `,
    values
  );

  const dataResult = await pool.query(
    `
      SELECT
        id,
        recipient_user_id,
        actor_user_id,
        title,
        message,
        notification_type,
        action_url,
        metadata,
        read_at,
        created_at,
        (read_at IS NOT NULL) AS is_read
      FROM notifications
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

export async function findNotificationById(
  notificationId: string,
  userId: string
) {
  const result = await pool.query(
    `
      SELECT
        *,
        (read_at IS NOT NULL) AS is_read
      FROM notifications
      WHERE id = $1
        AND recipient_user_id = $2
      LIMIT 1
    `,
    [notificationId, userId]
  );

  return result.rows[0] ?? null;
}

export async function countUnreadNotifications(userId: string) {
  const result = await pool.query(
    `
      SELECT COUNT(*)::int AS unread_count
      FROM notifications
      WHERE recipient_user_id = $1
        AND read_at IS NULL
    `,
    [userId]
  );

  return Number(result.rows[0]?.unread_count ?? 0);
}

export async function markNotificationAsRead(
  notificationId: string,
  userId: string
) {
  const result = await pool.query(
    `
      UPDATE notifications
      SET read_at = COALESCE(read_at, NOW())
      WHERE id = $1
        AND recipient_user_id = $2
      RETURNING
        *,
        (read_at IS NOT NULL) AS is_read
    `,
    [notificationId, userId]
  );

  return result.rows[0] ?? null;
}

export async function markAllNotificationsAsRead(
  userId: string
) {
  const result = await pool.query(
    `
      UPDATE notifications
      SET read_at = NOW()
      WHERE recipient_user_id = $1
        AND read_at IS NULL
      RETURNING id
    `,
    [userId]
  );

  return {
    updated_count: result.rowCount ?? 0,
  };
}

export async function deleteNotification(
  notificationId: string,
  userId: string
) {
  const result = await pool.query(
    `
      DELETE FROM notifications
      WHERE id = $1
        AND recipient_user_id = $2
      RETURNING id
    `,
    [notificationId, userId]
  );

  return result.rows[0] ?? null;
}
