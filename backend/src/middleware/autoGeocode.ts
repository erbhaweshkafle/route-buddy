import type { Request, Response, NextFunction } from 'express';
import { Parcel } from '../models/Parcel.js';
import { getGeocodingProvider } from '../services/geocoding.js';

export async function autoGeocode(req: Request, res: Response, _next: NextFunction): Promise<void> {
  const parcelId = res.locals.parcelId as string | undefined;

  if (!parcelId) {
    return;
  }

  try {
    const parcel = await Parcel.findById(parcelId);
    if (!parcel) {
      return;
    }

    const address = `${parcel.address.street}, ${parcel.address.city}, ${parcel.address.state} ${parcel.address.zip}`;
    const provider = getGeocodingProvider();
    const result = await provider.geocode(address);

    parcel.address.lat = result.lat;
    parcel.address.lng = result.lng;
    parcel.address.geocodeStatus = 'success';
    parcel.address.geocodedAt = new Date();
    await parcel.save();
  } catch (error) {
    // Update geocode status to failed but don't block the response
    try {
      await Parcel.findByIdAndUpdate(parcelId, {
        'address.geocodeStatus': 'failed',
      });
    } catch {
      // Silently fail - geocoding is best-effort
    }
  }
}
