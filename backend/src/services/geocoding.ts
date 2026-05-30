import axios from 'axios';
import { config } from '../config/index.js';
import type { GeocodingProvider, GeocodingResult } from '../types/index.js';

export class NominatimProvider implements GeocodingProvider {
  private baseUrl: string;

  constructor() {
    this.baseUrl = config.nominatimBaseUrl;
  }

  async geocode(address: string): Promise<GeocodingResult> {
    const response = await axios.get(this.baseUrl, {
      params: {
        q: address,
        format: 'json',
        limit: 1,
      },
      headers: {
        'User-Agent': 'RouteBuddy/1.0 (https://github.com/erbhaweshkafle/route-buddy)',
      },
    });

    const data = response.data as Array<{ lat: string; lon: string }>;

    if (!data || data.length === 0) {
      throw new Error(`No geocoding results found for address: ${address}`);
    }

    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
    };
  }
}

export class StubProvider implements GeocodingProvider {
  async geocode(_address: string): Promise<GeocodingResult> {
    return {
      lat: 39.0997,
      lng: -76.8483,
    };
  }
}

export function getGeocodingProvider(): GeocodingProvider {
  const provider = config.geocodeProvider;

  if (provider === 'stub') {
    return new StubProvider();
  }

  return new NominatimProvider();
}
