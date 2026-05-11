import { AdModel } from '../../modules/ads/ad.model.js';
import { logger } from '../../utils/logger.js';

/**
 * Seed realistic-feeling ads. Only free users see these — the ads service
 * filters by plan server-side.
 *
 * Placements:
 *   banner          — shown at the bottom of Home + Parcels screens
 *   startup_overlay — shown once at mobile app cold start
 *
 * Idempotent by title (ads are short-lived; we identify them by the
 * promotional title).
 */

interface SeedAd {
  title: string;
  body?: string;
  imageUrl?: string;
  ctaUrl?: string;
  ctaLabel?: string;
  placement: 'banner' | 'startup_overlay';
  priority: number;
}

const SEED_ADS: SeedAd[] = [
  {
    title: 'Route smarter — Go Premium',
    body: 'Unlimited parcels a day, zero ads. 7-day free trial.',
    ctaLabel: 'Upgrade',
    ctaUrl: 'https://routingbuddy.app/premium',
    placement: 'banner',
    priority: 100,
  },
  {
    title: 'Save 20% on your first month',
    body: 'Limited-time offer for new Premium subscribers.',
    ctaLabel: 'Get deal',
    ctaUrl: 'https://routingbuddy.app/premium?code=SAVE20',
    placement: 'banner',
    priority: 50,
  },
  {
    title: 'Welcome to Routing Buddy',
    body: 'Drivers save 2+ hours a day with optimized routes.',
    ctaLabel: 'Learn more',
    ctaUrl: 'https://routingbuddy.app',
    placement: 'startup_overlay',
    priority: 10,
  },
];

export async function seedAds(): Promise<{ createdCount: number }> {
  let created = 0;
  for (const ad of SEED_ADS) {
    const existing = await AdModel.findOne({ title: ad.title }).exec();
    if (existing) continue;
    await AdModel.create({ ...ad, active: true });
    created++;
  }
  logger.info(`[seed] ads: created ${created}`);
  return { createdCount: created };
}
