import { Router, type Request, type Response } from 'express';
import { Parcel } from '../models/Parcel.js';
import { detectCarrier } from '../services/carrierDetection.js';
import { autoGeocode } from '../middleware/autoGeocode.js';
import { getGeocodingProvider } from '../services/geocoding.js';
import { normalizeAddress } from '../services/addressNormalization.js';

const router = Router();

// POST /api/v1/parcels - Create parcel with auto-geocode + carrier detection
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { trackingNumber, address, status } = req.body;

    if (!trackingNumber || !address) {
      res.status(400).json({ error: 'trackingNumber and address are required' });
      return;
    }

    const carrierInfo = detectCarrier(trackingNumber);

    const parcel = new Parcel({
      trackingNumber,
      carrier: carrierInfo.carrier,
      status: status || 'pending',
      address: {
        street: address.street,
        city: address.city,
        state: address.state,
        zip: address.zip,
        lat: null,
        lng: null,
        geocodeStatus: 'pending',
        geocodedAt: null,
      },
      seed: false,
    });

    await parcel.save();

    // Set parcelId for autoGeocode middleware
    res.locals.parcelId = parcel._id?.toString();

    // Trigger auto-geocode (fire and forget for response speed).
    // This is intentional: the response returns geocodeStatus:'pending' and the client
    // must poll or use the "Fix address" flow to discover failures. This trade-off
    // prioritizes response latency over immediate geocode feedback.
    autoGeocode(req, res, () => {}).catch(() => {});

    res.status(201).json(parcel);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create parcel' });
  }
});

// GET /api/v1/parcels - List parcels with ?source=all|real|demo filter
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const source = req.query.source as string | undefined;

    let filter: Record<string, unknown> = {};
    if (source === 'demo') {
      filter = { seed: true };
    } else if (source === 'real') {
      filter = { seed: false };
    }
    // 'all' or undefined returns everything

    const parcels = await Parcel.find(filter).sort({ createdAt: -1 });
    res.json(parcels);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch parcels' });
  }
});

// POST /api/v1/parcels/:id/refreshGeocode - Re-geocode a parcel
// Accepts optional { address: string } in req.body to update the parcel's address before geocoding.
router.post('/:id/refreshGeocode', async (req: Request, res: Response): Promise<void> => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      res.status(404).json({ error: 'Parcel not found' });
      return;
    }

    // If the client sends a corrected address string, parse and update the parcel first
    const correctedAddress = req.body?.address as string | undefined;
    if (correctedAddress && typeof correctedAddress === 'string') {
      const normalized = normalizeAddress(correctedAddress);
      parcel.address.street = normalized.street;
      parcel.address.city = normalized.city;
      parcel.address.state = normalized.state;
      parcel.address.zip = normalized.zip;
    }

    const addressQuery = `${parcel.address.street}, ${parcel.address.city}, ${parcel.address.state} ${parcel.address.zip}`;
    const provider = getGeocodingProvider();

    try {
      const result = await provider.geocode(addressQuery);
      parcel.address.lat = result.lat;
      parcel.address.lng = result.lng;
      parcel.address.geocodeStatus = 'success';
      parcel.address.geocodedAt = new Date();
    } catch {
      parcel.address.geocodeStatus = 'failed';
    }

    await parcel.save();
    res.json(parcel);
  } catch (error) {
    res.status(500).json({ error: 'Failed to refresh geocode' });
  }
});

export default router;
