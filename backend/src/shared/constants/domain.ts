/**
 * Domain-wide constants.
 * Values live here so backend + admin can import without duplication.
 */

export const FREE_PLAN_DAILY_PARCEL_LIMIT = 13;
export const PREMIUM_TRIAL_DAYS = 7;
export const PREMIUM_PRICE_USD = 29;
export const PREMIUM_PRICE_CENTS = PREMIUM_PRICE_USD * 100;

// Cache TTLs (seconds) — align with the schema doc you approved.
export const CACHE_TTL = {
  ROUTE: 60 * 60,        // 1 hour
  SESSION: 7 * 24 * 3600, // 7 days
  API_RESPONSE: 5 * 60,   // 5 minutes
} as const;

// OTP settings (dev + prod)
export const OTP = {
  LENGTH: 6,
  TTL_SECONDS: 5 * 60,
  MAX_ATTEMPTS: 5,
  RESEND_COOLDOWN_SECONDS: 30,
} as const;

// Auth
export const AUTH = {
  ACCESS_TTL_DEFAULT: '15m',
  REFRESH_TTL_DEFAULT: '7d',
  BCRYPT_ROUNDS: 12,
} as const;
