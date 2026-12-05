
import { z } from "zod";

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Invalid calendar date");

export const auditLogFiltersSchema = z
  .object({
    actor_user_id: z.string().uuid().optional(),

    action: z.string().trim().min(1).max(100).optional(),

    module: z.string().trim().min(1).max(100).optional(),

    entity_type: z.string().trim().min(1).max(100).optional(),

    entity_id: z.string().trim().min(1).max(150).optional(),

    from_date: dateSchema.optional(),

    to_date: dateSchema.optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine(
    (data) =>
      !data.from_date ||
      !data.to_date ||
      data.from_date <= data.to_date,
    {
      message: "from_date cannot be later than to_date",
      path: ["to_date"],
    }
  );

export const createAuditLogSchema = z.object({
  actor_user_id: z.string().uuid().nullable().optional(),

  actor_username: z.string().trim().max(150).nullable().optional(),

  actor_roles: z.array(z.string().trim().min(1).max(100)).optional(),

  action: z.string().trim().min(1).max(100),

  module: z.string().trim().min(1).max(100),

  entity_type: z.string().trim().max(100).nullable().optional(),

  entity_id: z.string().trim().max(150).nullable().optional(),

  description: z.string().trim().max(5000).nullable().optional(),

  before_data: z.record(z.string(), z.unknown()).nullable().optional(),

  after_data: z.record(z.string(), z.unknown()).nullable().optional(),

  metadata: z.record(z.string(), z.unknown()).optional(),

  ip_address: z.string().max(100).nullable().optional(),

  user_agent: z.string().max(2000).nullable().optional(),

  request_id: z.string().max(150).nullable().optional(),
});
