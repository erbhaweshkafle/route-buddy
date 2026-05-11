import type { Ad, AdPlacement, ListAdsResponse } from '@route-buddy/contracts';
import { apiGet, apiPost } from './client.js';

/**
 * Ads client.
 *
 * The backend enforces the rule that only free users receive ads. If the
 * current user is on premium, the list is always empty — we still call
 * it from the `AdBanner` component so a plan change reflects immediately.
 */
export const adsApi = {
  list(placement: AdPlacement): Promise<ListAdsResponse> {
    return apiGet<ListAdsResponse>(`/ads?placement=${encodeURIComponent(placement)}`);
  },
  trackImpression(id: Ad['id']): Promise<unknown> {
    return apiPost(`/ads/${id}/impression`);
  },
  trackClick(id: Ad['id']): Promise<unknown> {
    return apiPost(`/ads/${id}/click`);
  },
};
