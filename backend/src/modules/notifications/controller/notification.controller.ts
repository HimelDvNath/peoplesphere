
import type { RequestHandler } from "express";

import * as notificationService from "../service/notification.service.js";

import {
  createNotificationSchema,
  notificationFiltersSchema,
} from "../../../global/validation/notification.validation.js";

function sendError(
  res: Parameters<RequestHandler>[1],
  error: unknown
) {
  if (error instanceof notificationService.NotificationServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  console.error("Notification controller error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}

function getUserId(req: Parameters<RequestHandler>[0]) {
  return req.auth?.user_id;
}

function getParam(
  req: Parameters<RequestHandler>[0],
  name: string
): string | undefined {
  const value = req.params[name];

  return typeof value === "string" ? value : undefined;
}

export const createNotificationController: RequestHandler = async (
  req,
  res
) => {
  try {
    const parsed = createNotificationSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const actorUserId = getUserId(req);

    if (!actorUserId) {
      res.status(401).json({
        success: false,
        message: "Unauthenticated user",
      });
      return;
    }

    const data = await notificationService.createNotification(
      parsed.data,
      actorUserId
    );

    res.status(201).json({
      success: true,
      message: "Notification created successfully",
      data,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getNotificationsController: RequestHandler = async (
  req,
  res
) => {
  try {
    const parsed = notificationFiltersSchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid filters",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const userId = getUserId(req);

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthenticated user",
      });
      return;
    }

    const filters = {
      page: parsed.data.page,
      limit: parsed.data.limit,
      ...(parsed.data.is_read !== undefined
        ? { is_read: parsed.data.is_read === "true" }
        : {}),
      ...(parsed.data.notification_type !== undefined
        ? { notification_type: parsed.data.notification_type }
        : {}),
    };

    const result = await notificationService.getNotifications(
      userId,
      filters
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getUnreadNotificationCountController: RequestHandler =
  async (req, res) => {
    try {
      const userId = getUserId(req);

      if (!userId) {
        res.status(401).json({
          success: false,
          message: "Unauthenticated user",
        });
        return;
      }

      const data =
        await notificationService.getUnreadNotificationCount(
          userId
        );

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const markNotificationAsReadController: RequestHandler =
  async (req, res) => {
    try {
      const notificationId = getParam(req, "id");
      const userId = getUserId(req);

      if (!notificationId) {
        res.status(400).json({
          success: false,
          message: "Invalid notification ID",
        });
        return;
      }

      if (!userId) {
        res.status(401).json({
          success: false,
          message: "Unauthenticated user",
        });
        return;
      }

      const data =
        await notificationService.markNotificationAsRead(
          notificationId,
          userId
        );

      res.status(200).json({
        success: true,
        message: "Notification marked as read",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const markAllNotificationsAsReadController: RequestHandler =
  async (req, res) => {
    try {
      const userId = getUserId(req);

      if (!userId) {
        res.status(401).json({
          success: false,
          message: "Unauthenticated user",
        });
        return;
      }

      const data =
        await notificationService.markAllNotificationsAsRead(
          userId
        );

      res.status(200).json({
        success: true,
        message: "All notifications marked as read",
        data,
      });
    } catch (error) {
      sendError(res, error);
    }
  };

export const deleteNotificationController: RequestHandler = async (
  req,
  res
) => {
  try {
    const notificationId = getParam(req, "id");
    const userId = getUserId(req);

    if (!notificationId) {
      res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
      return;
    }

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthenticated user",
      });
      return;
    }

    const data = await notificationService.deleteNotification(
      notificationId,
      userId
    );

    res.status(200).json({
      success: true,
      message: "Notification deleted successfully",
      data,
    });
  } catch (error) {
    sendError(res, error);
  }
};
