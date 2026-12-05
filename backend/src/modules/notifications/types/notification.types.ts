
export type NotificationType =
  | "GENERAL"
  | "SYSTEM"
  | "LEAVE"
  | "ATTENDANCE"
  | "PAYROLL"
  | "RECRUITMENT"
  | "PERFORMANCE";

export interface CreateNotificationInput {
  recipient_user_id: string;
  title: string;
  message: string;
  notification_type?: NotificationType | undefined;
  action_url?: string | null | undefined;
  metadata?: Record<string, unknown> | undefined;
}

export interface NotificationFilters {
  is_read?: boolean | undefined;
  notification_type?: NotificationType | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}
