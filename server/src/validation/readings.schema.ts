import { TimeSlot } from "@prisma/client";
import { z } from "zod";
import { dateOnlySchema, pastOrTodayDateSchema } from "./common";

export const TIME_SLOTS = [
  TimeSlot.MORNING,
  TimeSlot.AFTER_BREAKFAST,
  TimeSlot.AFTER_LUNCH,
  TimeSlot.AFTER_DINNER,
] as const;

export const timeSlotSchema = z.nativeEnum(TimeSlot, {
  errorMap: (issue) => {
    if (issue.code === z.ZodIssueCode.invalid_type && issue.received === "undefined") {
      return { message: "Time slot is required." };
    }
    return {
      message: `Time slot must be one of: ${TIME_SLOTS.join(", ")}.`,
    };
  },
});

export const glucoseValueSchema = z
  .number({
    required_error: "Glucose value is required.",
    invalid_type_error: "Glucose value must be a number.",
  })
  .int("Glucose value must be a whole number.")
  .min(40, "Glucose value must be at least 40 mg/dL.")
  .max(600, "Glucose value must be at most 600 mg/dL.");

export const createReadingSchema = z
  .object({
    date: pastOrTodayDateSchema,
    timeSlot: timeSlotSchema,
    glucoseValue: glucoseValueSchema,
  })
  .strict();

export const updateReadingSchema = createReadingSchema;

export const readingIdParamsSchema = z.object({
  id: z
    .string({ required_error: "Reading ID is required." })
    .regex(/^[1-9]\d*$/, "Reading ID must be a positive integer.")
    .transform(Number)
    .refine((value) => Number.isSafeInteger(value) && value <= 2_147_483_647, {
      message: "Reading ID is out of range.",
    }),
});

export const listReadingsQuerySchema = z
  .object({
    from: dateOnlySchema.optional(),
    to: dateOnlySchema.optional(),
    limit: z.coerce
      .number({ invalid_type_error: "Limit must be a number." })
      .int("Limit must be a whole number.")
      .min(1, "Limit must be at least 1.")
      .max(500, "Limit must be at most 500.")
      .default(200),
    page: z.coerce
      .number({ invalid_type_error: "Page must be a number." })
      .int("Page must be a whole number.")
      .min(1, "Page must be at least 1.")
      .max(1_000_000, "Page must be at most 1000000.")
      .default(1),
    order: z.enum(["asc", "desc"], {
      errorMap: () => ({ message: "Order must be either asc or desc." }),
    }).default("desc"),
  })
  .strict()
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: "The start date must be on or before the end date.",
    path: ["from"],
  });

export type CreateReadingInput = z.infer<typeof createReadingSchema>;
export type UpdateReadingInput = z.infer<typeof updateReadingSchema>;
export type ListReadingsQuery = z.infer<typeof listReadingsQuerySchema>;
