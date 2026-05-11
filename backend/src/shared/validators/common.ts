import { z } from 'zod';

/**
 * Reusable zod primitives shared across DTOs.
 * Module-specific DTOs live in each module's dto/ folder.
 */

// Matches a 24-char Mongo ObjectId.
export const ObjectIdSchema = z
  .string()
  .regex(/^[a-f0-9]{24}$/i, 'Invalid id');

// Coerce + validate page/limit query params. Safe defaults; caps max page size.
export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;

// US phone: lightweight E.164 check. Twilio will do the real validation.
export const PhoneSchema = z
  .string()
  .regex(/^\+[1-9]\d{6,14}$/, 'Phone must be E.164 format (e.g. +14105551234)');

export const EmailSchema = z.string().email().toLowerCase().trim();

// Password policy: MVP-appropriate, not extreme.
export const PasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password too long');

export const LngLatSchema = z.object({
  lng: z.number().gte(-180).lte(180),
  lat: z.number().gte(-90).lte(90),
});

export type LngLatInput = z.infer<typeof LngLatSchema>;
