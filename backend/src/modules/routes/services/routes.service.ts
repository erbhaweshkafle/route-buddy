import { createHash } from 'node:crypto';
import { parcelRepository } from '../../parcels/repositories/parcel.repository.js';
import { routeRepository } from '../repositories/route.repository.js';
import { osrmClient } from './osrm.client.js';
import { redis } from '../../../db/redis.js';
import { CACHE_TTL } from '../../../shared/constants/domain.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../../../shared/exceptions/AppError.js';
import type { GenerateRouteInput } from '../dto/route.dto.js';
import type { RouteDoc } from '../route.model.js';
import { logger } from '../../../utils/logger.js';

/**
 * Route generation with Redis caching.
 *
 * Cache key strategy:
 *  - normalize coords to 5 decimals (~1m precision)
 *  - sort the parcelIds and include the roundtrip flag
 *  - SHA-256 the canonical string → signature
 *  - Redis key:  route:<userId>:<signature>
 *
 * The signature is ALSO stored on the Mongo route doc. On reuse we hit
 * Redis first; if absent we check Mongo and warm Redis.
 */

function normalizeCoord(n: number): number {
  return Math.round(n * 1e5) / 1e5;
}

function buildSignature(
  parcelIds: string[],
  coords: Array<[number, number]>,
  returnToStart: boolean
): string {
  const canonical = JSON.stringify({
    ids: [...parcelIds].sort(),
    coords: coords.map(([lng, lat]) => [normalizeCoord(lng), normalizeCoord(lat)]),
    returnToStart,
  });
  return createHash('sha256').update(canonical).digest('hex');
}

function cacheKey(userId: string, signature: string): string {
  return `route:${userId}:${signature}`;
}

export const routesService = {
  async generate(userId: string, input: GenerateRouteInput): Promise<RouteDoc> {
    if (!input.parcelIds || input.parcelIds.length < 2) {
      throw new BadRequestError('parcelIds required (2+)');
    }

    const parcels = await parcelRepository.findManyByIdsForUser(userId, input.parcelIds);
    if (parcels.length !== input.parcelIds.length) {
      throw new BadRequestError('One or more parcelIds invalid');
    }

    const missingCoords = parcels.filter(
      (p) => typeof p.latitude !== 'number' || typeof p.longitude !== 'number'
    );
    if (missingCoords.length > 0) {
      throw new BadRequestError(
        `All parcels must have coordinates. Missing: ${missingCoords.length}`
      );
    }

    // Preserve input order so "first" anchor makes sense.
    const orderedParcels = input.parcelIds
      .map((id) => parcels.find((p) => String(p._id) === id)!)
      .filter(Boolean);
    const coords: Array<[number, number]> = orderedParcels.map((p) => [
      p.longitude as number,
      p.latitude as number,
    ]);
    const signature = buildSignature(input.parcelIds, coords, input.returnToStart);

    // 1) Redis cache
    const cached = await redis.get(cacheKey(userId, signature));
    if (cached) {
      try {
        const cachedRouteId = JSON.parse(cached).routeId as string;
        const doc = await routeRepository.findById(cachedRouteId);
        if (doc) return doc;
      } catch (err) {
        logger.warn('[routes] cache parse failed', { err });
      }
    }

    // 2) Mongo cache (same signature, same user, newest one)
    const mongoHit = await routeRepository.findLatestByUserAndSignature(userId, signature);
    if (mongoHit) {
      await redis.set(
        cacheKey(userId, signature),
        JSON.stringify({ routeId: String(mongoHit._id) }),
        'EX',
        CACHE_TTL.ROUTE
      );
      return mongoHit;
    }

    // 3) Compute via OSRM
    const trip = await osrmClient.optimizeTrip(coords, { returnToStart: input.returnToStart });
    const firstTrip = trip.trips[0];
    if (!firstTrip) throw new BadRequestError('No trip returned');

    const stops = trip.waypoints
      .slice()
      .sort((a, b) => a.waypoint_index - b.waypoint_index)
      .map((wp, idx) => {
        const parcel = orderedParcels[wp.trips_index];
        const [lng, lat] = wp.location;
        if (!parcel) throw new BadRequestError('Waypoint/parcel mismatch');
        return {
          parcelId: parcel._id,
          order: idx,
          lng,
          lat,
          address: parcel.address,
          legDistanceMeters: firstTrip.legs[idx]?.distance,
          legDurationSec: firstTrip.legs[idx]?.duration,
        };
      });

    const routeDoc = await routeRepository.create({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      userId: userId as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      parcelIds: input.parcelIds as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      optimizedStops: stops as any,
      totalDistance: firstTrip.distance,
      estimatedDuration: firstTrip.duration,
      routePolyline: firstTrip.geometry,
      signature,
    });

    await redis.set(
      cacheKey(userId, signature),
      JSON.stringify({ routeId: String(routeDoc._id) }),
      'EX',
      CACHE_TTL.ROUTE
    );

    return routeDoc;
  },

  async getById(userId: string, id: string): Promise<RouteDoc> {
    const doc = await routeRepository.findById(id);
    if (!doc) throw new NotFoundError('Route not found');
    if (String(doc.userId) !== userId) throw new ForbiddenError();
    return doc;
  },
};
