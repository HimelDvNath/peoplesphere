
import { z } from "zod";

const timeSchema = z.string().regex(
  /^([01]\d|2[0-3]):[0-5]\d$/,
  "Time must be in HH:mm format",
);

const profileSchema = z.object({
  company_name: z.string().trim().min(1).max(200),
  legal_name: z.string().trim().max(200),
  email: z.union([z.literal(""), z.string().trim().email()]),
  phone: z.string().trim().max(30),
  website: z.union([z.literal(""), z.string().trim().url()]),
  address: z.string().trim().max(1000),
  registration_number: z.string().trim().max(100),
  tax_identification_number: z.string().trim().max(100),
}).strict();

const workingHoursSchema = z.object({
  start_time: timeSchema,
  end_time: timeSchema,
  break_start_time: timeSchema,
  break_end_time: timeSchema,
  working_days: z.array(
    z.number().int().min(0).max(6),
  ).min(1).max(7),
}).strict().superRefine((data, ctx) => {
  if (data.end_time <= data.start_time) {
    ctx.addIssue({
      code: "custom",
      message: "End time must be after start time",
      path: ["end_time"],
    });
  }

  if (
    data.break_start_time < data.start_time ||
    data.break_end_time > data.end_time ||
    data.break_end_time <= data.break_start_time
  ) {
    ctx.addIssue({
      code: "custom",
      message: "Break time must be within working hours",
      path: ["break_start_time"],
    });
  }

  if (new Set(data.working_days).size !== data.working_days.length) {
    ctx.addIssue({
      code: "custom",
      message: "Working days cannot contain duplicates",
      path: ["working_days"],
    });
  }
});

const timezoneSchema = z.object({
  timezone: z.string().trim().min(1).max(100),
}).strict();

const policiesSchema = z.object({
  attendance_policy: z.string().max(5000),
  leave_policy: z.string().max(5000),
  remote_work_policy: z.string().max(5000),
  probation_policy: z.string().max(5000),
  notice_period_policy: z.string().max(5000),
  general_policy: z.string().max(5000),
}).strict();

export const settingKeySchema = z.enum([
  "company.profile",
  "company.working_hours",
  "company.timezone",
  "company.policies",
]);

export const updateCompanySettingSchema = z.object({
  setting_value: z.record(z.string(), z.unknown()),
}).strict();

export function validateCompanySettingValue(
  key: string,
  value: Record<string, unknown>,
) {
  switch (key) {
    case "company.profile":
      return profileSchema.parse(value);

    case "company.working_hours":
      return workingHoursSchema.parse(value);

    case "company.timezone":
      return timezoneSchema.parse(value);

    case "company.policies":
      return policiesSchema.parse(value);

    default:
      throw new Error("Unsupported company setting");
  }
}
