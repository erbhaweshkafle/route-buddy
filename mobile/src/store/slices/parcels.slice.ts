import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Parcel } from '@route-buddy/contracts';

/**
 * Parcels slice — source of truth for parcel lists and pending creates.
 *
 * Key shape decision: we keep a single `byId` map + ordered `ids` list.
 * Optimistic creates land in `byId` with a `clientId` (UUIDv4-ish) that
 * later gets replaced by the server id once the sync succeeds.
 */

export type ParcelRecord = Parcel & {
  /** Local-only uuid assigned when we create optimistically. Cleared after sync. */
  clientId?: string;
  /** Local-only sync state. */
  sync?: 'synced' | 'pending' | 'failed';
};

export interface ParcelsState {
  byId: Record<string, ParcelRecord>;
  /** Order is "most recent first" for list display. */
  ids: string[];
  /** Pagination metadata from the last list fetch. */
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
  /** Network fetch status for the list screen. */
  status: 'idle' | 'loading' | 'refreshing' | 'success' | 'error';
  error: string | null;
}

const initialState: ParcelsState = {
  byId: {},
  ids: [],
  page: 1,
  limit: 20,
  total: 0,
  hasMore: false,
  status: 'idle',
  error: null,
};

export const parcelsSlice = createSlice({
  name: 'parcels',
  initialState,
  reducers: {
    fetchStarted(state, action: PayloadAction<{ mode: 'loading' | 'refreshing' }>) {
      state.status = action.payload.mode;
      state.error = null;
    },
    fetchSucceeded(
      state,
      action: PayloadAction<{
        items: Parcel[];
        page: number;
        limit: number;
        total: number;
        hasMore: boolean;
        append: boolean;
      }>
    ) {
      const { items, page, limit, total, hasMore, append } = action.payload;

      if (!append) {
        // Start fresh but preserve any pending (unsynced) parcels.
        const pendingIds = state.ids.filter((id) => state.byId[id]?.sync === 'pending');
        const pendingMap: Record<string, ParcelRecord> = {};
        for (const id of pendingIds) {
          const rec = state.byId[id];
          if (rec) pendingMap[id] = rec;
        }
        state.byId = pendingMap;
        state.ids = [...pendingIds];
      }

      for (const item of items) {
        const existing = state.byId[item.id];
        state.byId[item.id] = existing
          ? { ...existing, ...item, sync: 'synced' }
          : { ...item, sync: 'synced' };
        if (!state.ids.includes(item.id)) state.ids.push(item.id);
      }
      state.page = page;
      state.limit = limit;
      state.total = total;
      state.hasMore = hasMore;
      state.status = 'success';
    },
    fetchFailed(state, action: PayloadAction<string>) {
      state.status = 'error';
      state.error = action.payload;
    },

    // ── Optimistic CRUD ─────────────────────────────────────────────
    optimisticInsert(state, action: PayloadAction<ParcelRecord>) {
      const p = action.payload;
      state.byId[p.id] = p;
      if (!state.ids.includes(p.id)) state.ids.unshift(p.id);
      state.total += 1;
    },
    replaceClientId(
      state,
      action: PayloadAction<{ clientId: string; serverParcel: Parcel }>
    ) {
      const { clientId, serverParcel } = action.payload;
      const idx = state.ids.indexOf(clientId);
      if (idx >= 0) state.ids.splice(idx, 1, serverParcel.id);
      delete state.byId[clientId];
      state.byId[serverParcel.id] = { ...serverParcel, sync: 'synced' };
    },
    markSyncFailed(state, action: PayloadAction<{ clientId: string; error: string }>) {
      const rec = state.byId[action.payload.clientId];
      if (rec) rec.sync = 'failed';
    },
    retryPending(state, action: PayloadAction<string>) {
      const rec = state.byId[action.payload];
      if (rec) rec.sync = 'pending';
    },

    upsert(state, action: PayloadAction<Parcel>) {
      const p = action.payload;
      state.byId[p.id] = { ...(state.byId[p.id] ?? {}), ...p, sync: 'synced' };
      if (!state.ids.includes(p.id)) state.ids.unshift(p.id);
    },
    remove(state, action: PayloadAction<string>) {
      delete state.byId[action.payload];
      state.ids = state.ids.filter((i) => i !== action.payload);
      state.total = Math.max(0, state.total - 1);
    },
    clear() {
      return initialState;
    },
  },
});

export const parcelsActions = parcelsSlice.actions;
export const parcelsReducer = parcelsSlice.reducer;
