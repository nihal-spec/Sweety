import { z } from "zod";
import { dateOnlySchema } from "./common";

export const reportQuerySchema = z
  .object({
    date: dateOnlySchema,
  })
  .strict();

export type ReportQuery = z.infer<typeof reportQuerySchema>;
