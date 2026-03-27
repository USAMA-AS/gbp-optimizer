import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  NEXTAUTH_URL: z.string().url().optional(),
  NEXTAUTH_SECRET: z.string().min(32, "NEXTAUTH_SECRET must be at least 32 characters"),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  // Google Business Profile / My Business API (Phase 2) - separate from sign-in OAuth
  GMB_CLIENT_ID: z.string().optional(),
  GMB_CLIENT_SECRET: z.string().optional(),
  GMB_REDIRECT_URI: z.string().url().optional(),
  TOKEN_ENCRYPTION_KEY: z.string().min(32, "TOKEN_ENCRYPTION_KEY must be 32+ chars for AES-256").optional(),
  // Team-only access: comma-separated. If both empty, all emails allowed (dev mode).
  ALLOWED_EMAIL_DOMAINS: z.string().optional(),
  ALLOWED_EMAILS: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

/** Placeholder env for Vercel build when vars aren't yet available. Avoids build-time failures. */
const BUILD_STUB: Env = {
  NODE_ENV: "development",
  DATABASE_URL: "postgresql://build:build@localhost:5432/build",
  NEXTAUTH_SECRET: "build-placeholder-secret-minimum-32-characters",
};

export function getEnv(): Env {
  if (cached) return cached;

  const raw = {
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    NEXTAUTH_URL: process.env.NEXTAUTH_URL,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    GMB_CLIENT_ID: process.env.GMB_CLIENT_ID,
    GMB_CLIENT_SECRET: process.env.GMB_CLIENT_SECRET,
    GMB_REDIRECT_URI: process.env.GMB_REDIRECT_URI,
    TOKEN_ENCRYPTION_KEY: process.env.TOKEN_ENCRYPTION_KEY,
    ALLOWED_EMAIL_DOMAINS: process.env.ALLOWED_EMAIL_DOMAINS,
    ALLOWED_EMAILS: process.env.ALLOWED_EMAILS,
  };

  const result = envSchema.safeParse(raw);

  if (result.success) {
    cached = result.data;
    return cached;
  }

  if (process.env.VERCEL && (!raw.DATABASE_URL || !raw.NEXTAUTH_SECRET)) {
    cached = BUILD_STUB;
    return cached;
  }

  const messages = result.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`);
  throw new Error(`Environment validation failed:\n${messages.join("\n")}`);
}
