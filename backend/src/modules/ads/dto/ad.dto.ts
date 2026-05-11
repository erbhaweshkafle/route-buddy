import { z } from 'zod';
import { ObjectIdSchema, PaginationQuerySchema } from '../../../shared/validators/common.js';

export const AdPlacementEnum = z.enum(['banner', 'startup_overlay']);

export const CreateAdDto = z.object({
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().max(400).optional(),
  imageUrl: z.string().url().max(600).optional(),
  ctaUrl: z.string().url().max(600).optional(),
  ctaLabel: z.string().trim().max(40).optional(),
  placement: AdPlacementEnum,
  active: z.boolean().default(true),
  priority: z.number().int().min(0).max(1000).default(0),
  startAt: z.coerce.date().optional(),
  endAt: z.coerce.date().optional(),
});

export type CreateAdInput = z.infer<typeof CreateAdDto>;

export const UpdateAdDto = CreateAdDto.partial();

export const ListAdsPublicQuery = z.object({
  placement: AdPlacementEnum.default('banner'),
});

export const ListAdsAdminQuery = PaginationQuerySchema;

export const AdIdParam = z.object({ id: ObjectIdSchema });
