
import { Router } from "express";

import {
  createNotificationController,
  getNotificationsController,
  getUnreadNotificationCountController,
  markNotificationAsReadController,
  markAllNotificationsAsReadController,
  deleteNotificationController,
} from "../modules/notifications/controller/notification.controller.js";

import { authenticate } from "../global/middlewares/authenticate.middleware.js";
import { authorize } from "../global/middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);

// Create notification (HR/Admin)
router.post(
  "/",
  authorize("notification.create"),
  createNotificationController
);

// Current user's notifications
router.get(
  "/",
  authorize("notification.read"),
  getNotificationsController
);

// Unread count
router.get(
  "/unread-count",
  authorize("notification.read"),
  getUnreadNotificationCountController
);

// Mark all as read
router.patch(
  "/read-all",
  authorize("notification.read"),
  markAllNotificationsAsReadController
);

// Mark one as read
router.patch(
  "/:id/read",
  authorize("notification.read"),
  markNotificationAsReadController
);

// Delete own notification
router.delete(
  "/:id",
  authorize("notification.read"),
  deleteNotificationController
);

export default router;
