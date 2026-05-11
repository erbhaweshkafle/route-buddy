import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Ad, AdPlacement } from '@route-buddy/contracts';

/**
 * Ads slice — tiny. We cache the last fetched list per placement so banner
 * components don't fetch on every screen mount.
 */
export interface AdsState {
  banner: Ad[];
  startupOverlay: Ad[];
  lastFetched: Partial<Record<AdPlacement, number>>;
}

const initialState: AdsState = {
  banner: [],
  startupOverlay: [],
  lastFetched: {},
};

export const adsSlice = createSlice({
  name: 'ads',
  initialState,
  reducers: {
    setAds(
      state,
      action: PayloadAction<{ placement: AdPlacement; ads: Ad[]; at: number }>
    ) {
      const { placement, ads, at } = action.payload;
      if (placement === 'banner') state.banner = ads;
      else state.startupOverlay = ads;
      state.lastFetched[placement] = at;
    },
    clear() {
      return initialState;
    },
  },
});

export const adsActions = adsSlice.actions;
export const adsReducer = adsSlice.reducer;
