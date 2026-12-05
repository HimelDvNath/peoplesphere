
import { z } from "zod";

const dateSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  "Date must be in YYYY-MM-DD format"
);

const holidayTypeSchema = z.enum([
  "PUBLIC",
  "COMPANY",
  "OPTIONAL",
  "SPECIAL",
]);

export const createHolidaySchema = z
  .object({
    name: z.string().trim().min(2).max(150),
    description: z.string().trim().nullable().optional(),
    holiday_type: holidayTypeSchema,
    start_date: dateSchema,
    end_date: dateSchema,
  })
  .refine(
    (data) => data.end_date >= data.start_date,
    {
      message: "End date cannot be before start date",
      path: ["end_date"],
    }
  );

export const updateHolidaySchema = z
  .object({
    name: z.string().trim().min(2).max(150).optional(),
    description: z.string().trim().nullable().optional(),
    holiday_type: holidayTypeSchema.optional(),
    start_date: dateSchema.optional(),
    end_date: dateSchema.optional(),
    is_active: z.boolean().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field is required" }
  );

export const holidayFiltersSchema = z.object({
  search: z.string().trim().optional(),
  holiday_type: holidayTypeSchema.optional(),
  is_active: z.enum(["true", "false"]).optional(),
  from_date: dateSchema.optional(),
  to_date: dateSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateWeeklyOffDaySchema = z.object({
  day_of_week: z.number().int().min(0).max(6),
  is_active: z.boolean(),
});

export const calendarFiltersSchema = z
  .object({
    from_date: dateSchema,
    to_date: dateSchema,
  })
  .refine(
    (data) => data.to_date >= data.from_date,
    {
      message: "To date cannot be before from date",
      path: ["to_date"],
    }
  );

export const calendarDateSchema = z.object({
  date: dateSchema,
});
