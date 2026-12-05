
export interface CreateAuditLogInput {
  actor_user_id?: string | null | undefined;
  actor_username?: string | null | undefined;
  actor_roles?: string[] | undefined;

  action: string;
  module: string;

  entity_type?: string | null | undefined;
  entity_id?: string | null | undefined;

  description?: string | null | undefined;

  before_data?: Record<string, unknown> | null | undefined;
  after_data?: Record<string, unknown> | null | undefined;
  metadata?: Record<string, unknown> | undefined;

  ip_address?: string | null | undefined;
  user_agent?: string | null | undefined;
  request_id?: string | null | undefined;
}

export interface AuditLogFilters {
  actor_user_id?: string | undefined;
  action?: string | undefined;
  module?: string | undefined;
  entity_type?: string | undefined;
  entity_id?: string | undefined;

  from_date?: string | undefined;
  to_date?: string | undefined;

  page?: number | undefined;
  limit?: number | undefined;
}

export interface AuditLogActor {
  user_id: string;
  username?: string | undefined;
  roles: string[];
}
