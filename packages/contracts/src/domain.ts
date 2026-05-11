import { z } from 'zod';

export const UserRoleSchema = z.enum(['driver', 'admin']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const SubscriptionPlanSchema = z.enum(['free', 'premium']);
export type SubscriptionPlan = z.infer<typeof SubscriptionPlanSchema>;

export const SubscriptionStatusSchema = z.enum([
  'inactive',
  'trialing',
  'active',
  'past_due',
  'canceled',
  'expired',
]);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

export const DeliveryStatusSchema = z.enum([
  'pending',
  'out_for_delivery',
  'delivered',
  'failed',
  'returned',
]);
export type DeliveryStatus = z.infer<typeof DeliveryStatusSchema>;

export const BarcodeTypeSchema = z.enum([
  'CODE_128',
  'CODE_39',
  'EAN_13',
  'UPC_A',
  'QR_CODE',
  'DATA_MATRIX',
  'PDF_417',
  'UNKNOWN',
]);
export type BarcodeType = z.infer<typeof BarcodeTypeSchema>;

export const ScanTypeSchema = z.enum(['barcode', 'qr', 'manual', 'image']);
export type ScanType = z.infer<typeof ScanTypeSchema>;

export const ScanResultSchema = z.enum(['success', 'failed', 'duplicate']);
export type ScanResult = z.infer<typeof ScanResultSchema>;

export const AdPlacementSchema = z.enum(['banner', 'startup_overlay']);
export type AdPlacement = z.infer<typeof AdPlacementSchema>;

// Primitive shared schemas
export const ObjectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');
export const EmailSchema = z.string().email().toLowerCase().trim();
export const PhoneSchema = z
  .string()
  .regex(/^\+[1-9]\d{6,14}$/, 'Phone must be E.164 format (e.g. +14105551234)');

// Public user shape (returned by the API)
export const PublicUserSchema = z.object({
  id: ObjectIdSchema,
  fullName: z.string().optional(),
  email: EmailSchema.optional(),
  phone: z.string().optional(),
  role: UserRoleSchema,
  subscriptionPlan: SubscriptionPlanSchema,
  subscriptionStatus: SubscriptionStatusSchema,
  trialEndDate: z.string().datetime().optional(),
  parcelsUsedToday: z.number().int().nonnegative(),
  createdAt: z.string().datetime(),
});
export type PublicUser = z.infer<typeof PublicUserSchema>;

// Token pair
export const TokenPairSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number().int().positive(),
});
export type TokenPair = z.infer<typeof TokenPairSchema>;

// Pagination request
export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
