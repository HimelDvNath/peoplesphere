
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

const employmentStatusSchema = z.enum([
  "ACTIVE",
  "PROBATION",
  "RESIGNED",
  "TERMINATED",
]);

export const employeeReportFiltersSchema = z
  .object({
    from_date: dateSchema.optional(),
    to_date: dateSchema.optional(),
    status: employmentStatusSchema.optional(),
    department_id: z.string().uuid().optional(),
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

export const monthlyJoiningReportSchema = z
  .object({
    from_date: dateSchema.optional(),
    to_date: dateSchema.optional(),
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
