import { z } from 'zod';
import { AdPlacementSchema, ObjectIdSchema } from './domain.js';

export const AdSchema = z.object({
  id: ObjectIdSchema,
  title: z.string(),
  body: z.string().optional(),
  imageUrl: z.string().optional(),
  ctaUrl: z.string().optional(),
  ctaLabel: z.string().optional(),
  placement: AdPlacementSchema,
  active: z.boolean(),
  priority: z.number().int(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
  createdAt: z.string().datetime(),
});
export type Ad = z.infer<typeof AdSchema>;

export const ListAdsQuerySchema = z.object({
  placement: AdPlacementSchema.default('banner'),
});
export type ListAdsQuery = z.infer<typeof ListAdsQuerySchema>;

export const ListAdsResponseSchema = z.object({
  ads: z.array(AdSchema),
});
export type ListAdsResponse = z.infer<typeof ListAdsResponseSchema>;

// Admin ad CRUD (separate from public shape to avoid leaking internal fields)
export const CreateAdRequestSchema = z.object({
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().max(400).optional(),
  imageUrl: z.string().url().max(600).optional(),
  ctaUrl: z.string().url().max(600).optional(),
  ctaLabel: z.string().trim().max(40).optional(),
  placement: AdPlacementSchema,
  active: z.boolean().default(true),
  priority: z.number().int().min(0).max(1000).default(0),
  startAt: z.coerce.date().optional(),
  endAt: z.coerce.date().optional(),
});
export type CreateAdRequest = z.infer<typeof CreateAdRequestSchema>;

export const UpdateAdRequestSchema = CreateAdRequestSchema.partial();
export type UpdateAdRequest = z.infer<typeof UpdateAdRequestSchema>;
