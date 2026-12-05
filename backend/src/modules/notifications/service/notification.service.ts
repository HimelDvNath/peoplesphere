
import * as notificationRepository from "../repository/notification.repository.js";

import type {
  CreateNotificationInput,
  NotificationFilters,
} from "../types/notification.types.js";

export class NotificationServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = "NotificationServiceError";
  }
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validateUuid(value: string) {
  if (!UUID_REGEX.test(value)) {
    throw new NotificationServiceError(
      "Invalid UUID",
      400
    );
  }
}

export async function createNotification(
  input: CreateNotificationInput,
  actorUserId: string | null = null
) {
  validateUuid(input.recipient_user_id);

  if (actorUserId) {
    validateUuid(actorUserId);
  }

  return notificationRepository.createNotification(
    input,
    actorUserId
  );
}

export async function getNotifications(
  userId: string,
  filters: NotificationFilters
) {
  return notificationRepository.findNotifications(
    userId,
    filters
  );
}

export async function getUnreadNotificationCount(
  userId: string
) {
  return {
    unread_count:
      await notificationRepository.countUnreadNotifications(
        userId
      ),
  };
}

export async function markNotificationAsRead(
  notificationId: string,
  userId: string
) {
  validateUuid(notificationId);

  const notification =
    await notificationRepository.markNotificationAsRead(
      notificationId,
      userId
    );

  if (!notification) {
    throw new NotificationServiceError(
      "Notification not found",
      404
    );
  }

  return notification;
}

export async function markAllNotificationsAsRead(
  userId: string
) {
  return notificationRepository.markAllNotificationsAsRead(
    userId
  );
}

export async function deleteNotification(
  notificationId: string,
  userId: string
) {
  validateUuid(notificationId);

  const deleted = await notificationRepository.deleteNotification(
    notificationId,
    userId
  );

  if (!deleted) {
    throw new NotificationServiceError(
      "Notification not found",
      404
    );
  }

  return deleted;
}
