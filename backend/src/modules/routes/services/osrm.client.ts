import axios from 'axios';
import { env } from '../../../config/env.js';
import { ExternalServiceError } from '../../../shared/exceptions/AppError.js';
import { logger } from '../../../utils/logger.js';

/**
 * Thin wrapper over OSRM's /trip endpoint (TSP-style stop ordering).
 * Coordinates are [lng, lat] per OSRM convention.
 *
 * We use /trip for route optimization (reordering stops). For MVP we treat
 * the first stop as the start and optionally return to it.
 */

export interface OsrmTripWaypoint {
  waypoint_index: number;
  trips_index: number;
  location: [number, number];
}

export interface OsrmTrip {
  distance: number;      // meters
  duration: number;      // seconds
  geometry: string;      // encoded polyline
  legs: Array<{ distance: number; duration: number }>;
}

export interface OsrmTripResponse {
  code: string;
  trips: OsrmTrip[];
  waypoints: OsrmTripWaypoint[];
}

const http = axios.create({
  baseURL: env.OSRM_BASE_URL,
  timeout: 10_000,
});

export const osrmClient = {
  async optimizeTrip(
    coords: Array<[number, number]>,
    options: { returnToStart?: boolean } = {}
  ): Promise<OsrmTripResponse> {
    if (coords.length < 2) {
      throw new ExternalServiceError('OSRM', 'At least 2 coordinates required');
    }

    const coordPath = coords.map(([lng, lat]) => `${lng},${lat}`).join(';');
    // OSRM /trip combinations:
    //  - roundtrip=true  → visit all stops, return to start
    //  - roundtrip=false → requires both source=first and destination=last
    // "any" destination is only valid with roundtrip=true, so we pin accordingly.
    const query = options.returnToStart
      ? {
          roundtrip: 'true',
          source: 'first',
          geometries: 'polyline',
          overview: 'full',
        }
      : {
          roundtrip: 'false',
          source: 'first',
          destination: 'last',
          geometries: 'polyline',
          overview: 'full',
        };

    try {
      const { data } = await http.get<OsrmTripResponse>(`/trip/v1/driving/${coordPath}`, {
        params: query,
      });
      if (data.code !== 'Ok') {
        throw new ExternalServiceError('OSRM', `Trip failed: ${data.code}`);
      }
      return data;
    } catch (err) {
      if (err instanceof ExternalServiceError) throw err;
      logger.error('[osrm] trip call failed', { err });
      throw new ExternalServiceError('OSRM', 'Routing service unavailable');
    }
  },

  async health(): Promise<boolean> {
    try {
      const res = await http.get('/health', { timeout: 2000 });
      return res.status === 200;
    } catch {
      return false;
    }
  },
};
