import { z } from 'zod';
import { ObjectIdSchema } from './domain.js';

export const RouteStopSchema = z.object({
  parcelId: ObjectIdSchema,
  order: z.number().int().nonnegative(),
  lng: z.number(),
  lat: z.number(),
  address: z.string().optional(),
  estimatedArrivalSec: z.number().optional(),
  legDistanceMeters: z.number().optional(),
  legDurationSec: z.number().optional(),
});
export type RouteStop = z.infer<typeof RouteStopSchema>;

export const RouteSchema = z.object({
  id: ObjectIdSchema,
  userId: ObjectIdSchema,
  parcelIds: z.array(ObjectIdSchema),
  optimizedStops: z.array(RouteStopSchema),
  totalDistance: z.number().optional(),      // meters
  estimatedDuration: z.number().optional(),  // seconds
  routePolyline: z.string().optional(),      // encoded polyline
  signature: z.string().optional(),
  createdAt: z.string().datetime(),
});
export type Route = z.infer<typeof RouteSchema>;

export const GenerateRouteRequestSchema = z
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
export type GenerateRouteRequest = z.infer<typeof GenerateRouteRequestSchema>;

export const RouteResponseSchema = z.object({ route: RouteSchema });
export type RouteResponse = z.infer<typeof RouteResponseSchema>;
