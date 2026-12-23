import { z } from "zod";
import { isFutureDateOnly, isValidDateOnly } from "./dates";

export const loginFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const registerFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(80, "Name must be at most 80 characters."),
    email: z
      .string()
      .trim()
      .min(1, "Email is required.")
      .email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(72, "Password must be at most 72 characters."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type RegisterFormValues = z.infer<typeof registerFormSchema>;

export const readingFormSchema = z.object({
  date: z
    .string()
    .min(1, "Date is required.")
    .refine(isValidDateOnly, "Enter a valid date.")
    .refine((value) => !isFutureDateOnly(value), "Future dates are not allowed."),
  timeSlot: z.enum(["MORNING", "AFTER_BREAKFAST", "AFTER_LUNCH", "AFTER_DINNER"], {
    errorMap: () => ({ message: "Choose a valid time slot." }),
  }),
  glucoseValue: z
    .string()
    .trim()
    .min(1, "Glucose value is required.")
    .regex(/^\d+$/, "Enter a whole number between 40 and 600.")
    .refine((value) => {
      const numeric = Number(value);
      return numeric >= 40 && numeric <= 600;
    }, "Glucose value must be between 40 and 600 mg/dL."),
});

export type ReadingFormValues = z.infer<typeof readingFormSchema>;
