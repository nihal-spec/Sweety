import "dotenv/config";
import { z } from "zod";
import { DEFAULT_APP_TIMEZONE, isValidTimeZone } from "../lib/timezone";

const booleanString = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().trim().min(1).optional(),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required."),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters."),
  JWT_EXPIRES_IN: z.string().min(1).default("7d"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  APP_TIMEZONE: z
    .string()
    .trim()
    .default(DEFAULT_APP_TIMEZONE)
    .refine(isValidTimeZone, {
      message: "APP_TIMEZONE must be a valid IANA time zone name, for example Asia/Kolkata.",
    }),
  SERVE_CLIENT: booleanString,
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(`Invalid environment configuration:\n${issues}`);
}

export const env = parsed.data;
