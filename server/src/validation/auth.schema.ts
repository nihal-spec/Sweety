import { z } from "zod";

export const emailSchema = z
  .string({
    required_error: "Email is required.",
    invalid_type_error: "Email must be text.",
  })
  .trim()
  .toLowerCase()
  .min(1, "Email is required.")
  .max(255, "Email must be at most 255 characters.")
  .email("Enter a valid email address.");

export const registerSchema = z
  .object({
    name: z
      .string({
        required_error: "Name is required.",
        invalid_type_error: "Name must be text.",
      })
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(80, "Name must be at most 80 characters."),
    email: emailSchema,
    password: z
      .string({
        required_error: "Password is required.",
        invalid_type_error: "Password must be text.",
      })
      .min(8, "Password must be at least 8 characters.")
      .max(72, "Password must be at most 72 characters."),
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z
      .string({
        required_error: "Password is required.",
        invalid_type_error: "Password must be text.",
      })
      .min(1, "Password is required."),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
