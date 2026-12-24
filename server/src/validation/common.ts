import { z } from "zod";
import { isFutureDateString, isValidDateString } from "../lib/date";

const DATE_FORMAT_MESSAGE = "Date must use the YYYY-MM-DD format.";

/** A real calendar date in YYYY-MM-DD format. */
export const dateOnlySchema = z
  .string({
    required_error: "Date is required.",
    invalid_type_error: "Date must be a YYYY-MM-DD string.",
  })
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, DATE_FORMAT_MESSAGE)
  .refine(isValidDateString, "Enter a valid calendar date.");

/** A calendar date that is not later than today in the configured APP_TIMEZONE. */
export const pastOrTodayDateSchema = dateOnlySchema.refine(
  (value) => !isFutureDateString(value),
  "Future dates are not allowed.",
);
