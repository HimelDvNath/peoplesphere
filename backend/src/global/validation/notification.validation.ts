
import { z } from "zod";

const notificationTypeSchema = z.enum([
  "GENERAL",
  "SYSTEM",
  "LEAVE",
  "ATTENDANCE",
  "PAYROLL",
  "RECRUITMENT",
  "PERFORMANCE",
]);

export const createNotificationSchema = z.object({
  recipient_user_id: z.string().uuid(),

  title: z.string().trim().min(1).max(200),

  message: z.string().trim().min(1).max(5000),

  notification_type: notificationTypeSchema.optional(),

  action_url: z.string().trim().max(500).nullable().optional(),

  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const notificationFiltersSchema = z.object({
  is_read: z.enum(["true", "false"]).optional(),

  notification_type: notificationTypeSchema.optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),
});
