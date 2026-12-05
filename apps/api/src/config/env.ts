/**
 * Environment configuration — validated at startup.
 * If a required variable is missing, the app refuses to start.
 * This catches misconfiguration in staging before it reaches production.
 */
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3001),

  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  REDIS_URL: z.string().min(1, 'REDIS_URL is required'),

  // JWT
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRY: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRY: z.string().default('30d'),

  // Adaptive Engine
  ADAPTIVE_ENGINE_URL: z.string().url().default('http://localhost:8000'),

  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().default(''),
  GOOGLE_CLIENT_SECRET: z.string().default(''),
  // Comma-separated list of trusted frontend origins for Google SSO redirect URIs.
  // Example: https://app.cognimesh.io,https://teacher.cognimesh.io
  ALLOWED_REDIRECT_ORIGINS: z.string().default('http://localhost:3000'),

  // Comma-separated list of frontend origins CORS allows to call this API.
  // Was previously hardcoded in app.ts to https://app.cognimesh.io — a
  // custom domain that may not exist yet — which would silently CORS-block
  // every request (Google SSO included) from whatever domain the frontend
  // actually deploys to (e.g. mindmesh-edu.web.app) until that
  // domain is live. Falls back to the same cognimesh.io domains so an
  // already-working deploy keeps working without this var set.
  CORS_ORIGIN: z.string().default('https://app.cognimesh.io,https://teacher.cognimesh.io'),

  // Email
  SMTP_HOST: z.string().default('localhost'),
  SMTP_PORT: z.coerce.number().default(1025),
  SMTP_FROM: z.string().email().default('noreply@cognimesh.local'),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),

  // Feature flags
  ENABLE_AI_QUESTION_GEN: z
    .string()
    .transform((v) => v === 'true')
    .default(false),
  ENABLE_LEADERBOARD: z
    .string()
    // v8 ignore next - tiny transform evaluated at import-time parse
    .transform((v) => v === 'true')
    .default(true),
  // The login page's "try a demo lesson": a throwaway student account with no
  // sign-up and no adult's consent. Off unless turned on; when off, POST
  // /auth/demo doesn't exist.
  ENABLE_DEMO: z
    .string()
    // v8 ignore next - tiny transform evaluated at import-time parse
    .transform((v) => v === 'true')
    .default(false),
  // Kill-switch for teacher accounts: blocks new teacher registration and
  // login (including Google SSO) for both new and existing teacher users.
  ENABLE_TEACHER_LOGIN: z
    .string()
    // v8 ignore next - tiny transform evaluated at import-time parse
    .transform((v) => v === 'true')
    .default(true),
});

const parsed = envSchema.safeParse(process.env);

/* v8 ignore next 4 - process.exit kills the test runner; validated by integration tests */
if (!parsed.success) {
  console.error('Invalid environment configuration:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
