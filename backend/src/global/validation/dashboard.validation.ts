
import { z } from "zod";

export const dashboardQuerySchema = z.object({
  upcoming_days: z.coerce
    .number()
    .int()
    .min(1)
    .max(90)
    .default(30),
});
