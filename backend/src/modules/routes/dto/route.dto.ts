import { z } from 'zod';
import { ObjectIdSchema } from '../../../shared/validators/common.js';

/**
 * Body for POST /routes/generate.
 * Either pass parcelIds (server looks up coordinates) or explicit stops.
 * At least one mode required.
 */
export const GenerateRouteDto = z
  .object({
    parcelIds: z.array(ObjectIdSchema).min(2).max(50).optional(),
    startLocation: z
      .object({
        lng: z.number().gte(-180).lte(180),
        lat: z.number().gte(-90).lte(90),
      })
      .optional(),
    returnToStart: z.boolean().default(false),
  })
  .refine((v) => (v.parcelIds && v.parcelIds.length >= 2), {
    message: 'parcelIds is required (2–50 ids) for MVP',
    path: ['parcelIds'],
  });

export type GenerateRouteInput = z.infer<typeof GenerateRouteDto>;

export const RouteIdParam = z.object({ id: ObjectIdSchema });
