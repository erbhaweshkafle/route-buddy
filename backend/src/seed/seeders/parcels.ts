import { ParcelModel } from '../../modules/parcels/parcel.model.js';
import type { UserDoc } from '../../modules/users/user.model.js';
import { logger } from '../../utils/logger.js';
import { COURIERS, MARYLAND_ADDRESSES, RECIPIENT_NAMES } from '../data/maryland-addresses.js';
import type { makeRng } from '../rng.js';

/**
 * Seeds ~150 parcels across the 15 drivers. Distribution of delivery
 * statuses is weighted to look like a live operation:
 *   pending 45 / out_for_delivery 20 / delivered 30 / failed 5
 *
 * Tracking numbers follow the pattern the brief calls out: RB-1000000+N.
 * Timestamps are spread across the last 14 days.
 *
 * Idempotent: if the parcel count is already >= target, does nothing.
 */
export async function seedParcels(
  rng: ReturnType<typeof makeRng>,
  drivers: UserDoc[],
  targetCount = 150
): Promise<{ createdCount: number }> {
  const existing = await ParcelModel.countDocuments().exec();
  if (existing >= targetCount) {
    logger.info(`[seed] parcels: ${existing} already present — skipping`);
    return { createdCount: 0 };
  }

  const toCreate = targetCount - existing;
  const docs: Record<string, unknown>[] = [];

  for (let i = 0; i < toCreate; i++) {
    const driver = drivers[rng.int(0, drivers.length - 1)]!;
    const address = MARYLAND_ADDRESSES[rng.int(0, MARYLAND_ADDRESSES.length - 1)]!;
    const courier = rng.pick(COURIERS);
    const recipient = RECIPIENT_NAMES[rng.int(0, RECIPIENT_NAMES.length - 1)]!;

    const trackingNumber = `RB-${1_000_000 + existing + i}`;
    const deliveryStatus = rng.weightedPick([
      { value: 'pending', weight: 45 },
      { value: 'out_for_delivery', weight: 20 },
      { value: 'delivered', weight: 30 },
      { value: 'failed', weight: 5 },
    ]);

    const createdAt = rng.timestampBetweenDaysAgo(0, 14);

    // Slight coordinate jitter so markers don't perfectly overlap.
    const latJitter = (rng.next() - 0.5) * 0.003;
    const lngJitter = (rng.next() - 0.5) * 0.003;
    const lat = Math.round((address.lat + latJitter) * 100_000) / 100_000;
    const lng = Math.round((address.lng + lngJitter) * 100_000) / 100_000;

    docs.push({
      userId: driver._id,
      trackingNumber,
      courierName: courier,
      recipientName: recipient,
      recipientPhone: `+1410555${String(rng.int(0, 9_999)).padStart(4, '0')}`,
      address: `${address.address}, ${address.city}, MD`,
      latitude: lat,
      longitude: lng,
      location: { type: 'Point', coordinates: [lng, lat] },
      barcodeType: rng.pick(['CODE_128', 'CODE_39', 'QR_CODE', 'UPC_A'] as const),
      deliveryStatus,
      notes: rng.chance(0.15) ? rng.pick(
        [
          'Leave at front door',
          'Ring bell — dog behind gate',
          'Signature required',
          'Fragile — handle with care',
          'Back door, code 1234',
        ] as const
      ) : undefined,
      createdAt,
      updatedAt: createdAt,
    });
  }

  if (docs.length > 0) {
    await ParcelModel.insertMany(docs, { ordered: false });
  }

  logger.info(`[seed] parcels: created ${docs.length}`);
  return { createdCount: docs.length };
}
