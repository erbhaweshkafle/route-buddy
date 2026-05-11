import 'dotenv/config';
import { z } from 'zod';

/**
 * Centralized, validated environment loader.
 *
 * Every env var the app reads MUST come through here. Anything missing or
 * malformed should crash the process at boot, never silently at request time.
 */

const EnvSchema = z.object({
  // Server
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  API_PREFIX: z.string().startsWith('/').default('/api/v1'),
  CORS_ORIGINS: z.string().default(''), // comma-separated
  LOG_LEVEL: z.preprocess(
    (v) => (typeof v === 'string' ? v.toLowerCase() : v),
    z.enum(['error', 'warn', 'info', 'http', 'debug'])
  ).default('info'),

  // Mongo
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),

  // Postgres
  POSTGRES_HOST: z.string().min(1),
  POSTGRES_PORT: z.coerce.number().int().positive().default(5432),
  POSTGRES_USER: z.string().min(1),
  POSTGRES_PASSWORD: z.string().min(1),
  POSTGRES_DB: z.string().min(1),

  // Redis
  REDIS_URL: z.string().min(1),

  // OSRM
  OSRM_BASE_URL: z.string().url(),

  // Rate limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),

  // ── Auth ──────────────────────────────────────────────
  // Secrets are required. In dev the compose env provides them.
  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be >=16 chars'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be >=16 chars'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),

  // ── Twilio (OTP via Verify) — OPTIONAL. Missing = stub mode ──
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_VERIFY_SID: z.string().optional(),

  // ── Google OAuth — OPTIONAL. Missing = stub mode ──
  GOOGLE_OAUTH_CLIENT_ID: z.string().optional(),
  GOOGLE_OAUTH_CLIENT_SECRET: z.string().optional(),

  // ── Stripe — OPTIONAL. Missing = stub mode ──
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_PRICE_PREMIUM_MONTHLY: z.string().optional(),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  // Use console here: logger imports env, so it isn't initialized yet.
  // eslint-disable-next-line no-console
  console.error('[env] Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;

export const env = {
  ...raw,
  isProd: raw.NODE_ENV === 'production',
  isDev: raw.NODE_ENV === 'development',
  isTest: raw.NODE_ENV === 'test',
  corsOrigins: raw.CORS_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  // Per-provider "is configured?" flags consumed by service factories.
  providers: {
    twilio: Boolean(raw.TWILIO_ACCOUNT_SID && raw.TWILIO_AUTH_TOKEN && raw.TWILIO_VERIFY_SID),
    google: Boolean(raw.GOOGLE_OAUTH_CLIENT_ID),
    stripe: Boolean(raw.STRIPE_SECRET_KEY),
  },
} as const;

export type Env = typeof env;
