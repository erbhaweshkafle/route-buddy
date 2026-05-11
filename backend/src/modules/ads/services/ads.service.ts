import { adRepository, type AdPlacement } from '../repositories/ad.repository.js';
import { subscriptionService } from '../../subscriptions/services/subscriptions.service.js';
import type { AdDoc } from '../ad.model.js';

/**
 * Business rules enforced here:
 *  - Ads ONLY served to free-plan users.
 *  - Placement whitelist enforced at the DTO + model level.
 *  - This service is the single source of truth for "should we show an ad".
 */
export const adsService = {
  async listForUser(userId: string, placement: AdPlacement): Promise<AdDoc[]> {
    const plan = await subscriptionService.getEffectivePlan(userId);
    if (plan !== 'free') return [];
    return adRepository.listActive(placement);
  },

  trackImpression(adId: string): Promise<unknown> {
    return adRepository.incrementImpressions(adId);
  },
  trackClick(adId: string): Promise<unknown> {
    return adRepository.incrementClicks(adId);
  },
};
