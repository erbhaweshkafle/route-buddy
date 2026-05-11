import { useCallback, useEffect } from 'react';
import type { Ad, AdPlacement } from '@route-buddy/contracts';
import { adsApi } from '../api/ads.api.js';
import { adsActions } from '../store/slices/ads.slice.js';
import { useAppDispatch, useAppSelector } from '../store/hooks.js';
import { logger } from '../utils/logger.js';

const REFRESH_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Fetches + caches ads for a placement. Returns empty list for premium
 * users even before the server round-trip, so AdBanner can bail early.
 */
export function useAds(placement: AdPlacement): { ads: Ad[]; refresh: () => Promise<void> } {
  const dispatch = useAppDispatch();
  const ads = useAppSelector((s) =>
    placement === 'banner' ? s.ads.banner : s.ads.startupOverlay
  );
  const lastFetched = useAppSelector((s) => s.ads.lastFetched[placement] ?? 0);
  const plan = useAppSelector((s) => s.user.current?.subscriptionPlan ?? 'free');

  const refresh = useCallback(async () => {
    try {
      const res = await adsApi.list(placement);
      dispatch(adsActions.setAds({ placement, ads: res.ads, at: Date.now() }));
    } catch (err) {
      logger.warn('ads', 'fetch failed', err);
    }
  }, [dispatch, placement]);

  useEffect(() => {
    if (plan === 'premium') return;
    if (Date.now() - lastFetched > REFRESH_MS) {
      refresh();
    }
    // Note: no polling — ads are refreshed on plan change or screen mount.
  }, [plan, lastFetched, refresh]);

  if (plan === 'premium') return { ads: [], refresh };
  return { ads, refresh };
}
