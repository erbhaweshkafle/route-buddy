/**
 * @route-buddy/contracts
 *
 * Single source of truth for API DTOs, response envelopes, and error codes
 * shared between backend, mobile, and admin.
 *
 * Backend imports these zod schemas for request validation and OpenAPI
 * generation. Mobile and admin import the inferred TypeScript types to
 * get compile-time safety for every request/response they touch.
 *
 * Rule: any DTO-shaped change MUST land here first. No parallel definitions
 * in backend/ or mobile/ — they must import from this package.
 */

export * from './envelope.js';
export * from './errors.js';
export * from './domain.js';
export * from './auth.js';
export * from './users.js';
export * from './parcels.js';
export * from './routes.js';
export * from './scans.js';
export * from './subscriptions.js';
export * from './ads.js';
export * from './analytics.js';
