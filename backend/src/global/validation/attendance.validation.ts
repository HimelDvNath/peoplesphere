import { z } from "zod";

import { ATTENDANCE_PUNCH_TYPES } from "../enums/attendance.enum.js";

export const createAttendancePunchSchema = z
    .object({
        punch_type: z.enum(ATTENDANCE_PUNCH_TYPES),

        idempotency_key: z.string().uuid("Invalid idempotency key"),
    })
    .strict();

export const attendancePunchListQuerySchema = z
    .object({
        page: z.coerce.number().int().min(1).default(1),

        limit: z.coerce.number().int().min(1).max(100).default(20),

        employee_id: z.string().uuid().optional(),

        punch_type: z.enum(ATTENDANCE_PUNCH_TYPES).optional(),

        from: z.string().datetime({ offset: true }).optional(),

        to: z.string().datetime({ offset: true }).optional(),
    })
    .strict()
    .superRefine((data, ctx) => {
        if (
            data.from &&
            data.to &&
            new Date(data.from).getTime() >= new Date(data.to).getTime()
        ) {
            ctx.addIssue({
                code: "custom",
                path: ["to"],
                message: "'to' must be later than 'from'",
            });
        }
    });

export type CreateAttendancePunchInput = z.infer<
    typeof createAttendancePunchSchema
>;

export type AttendancePunchListQuery = z.infer<
    typeof attendancePunchListQuerySchema
>;
