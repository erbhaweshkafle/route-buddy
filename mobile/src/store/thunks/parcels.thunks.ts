import NetInfo from '@react-native-community/netinfo';
import { ApiError, type CreateParcelRequest } from '@route-buddy/contracts';
import { parcelsApi } from '../../api/parcels.api.js';
import { scansApi } from '../../api/scans.api.js';
import { kickSync, isPretendingOffline } from '../../sync/SyncManager.js';
import { syncQueue } from '../../sync/queue.js';
import { logger } from '../../utils/logger.js';
import { parcelsActions, type ParcelRecord } from '../slices/parcels.slice.js';
import type { AppDispatch, RootState } from '../index.js';

/**
 * Optimistic parcel creation.
 *
 * Path A (online + not pretending): create via API, push real record.
 * Path B (offline or pretend): synthesize a local record, enqueue task,
 *   return immediately. SyncManager reconciles when connectivity returns.
 *
 * Returns the id used in Redux (either server id or clientId).
 */
export function createParcel(
  input: CreateParcelRequest,
  scanMeta?: { scanType: 'barcode' | 'qr' | 'manual'; rawValue?: string }
) {
  return async (dispatch: AppDispatch, _getState: () => RootState): Promise<{ id: string; queued: boolean }> => {
    const clientId = `local_${Date.now()}_${Math.floor(Math.random() * 1_000_000)}`;
    const now = new Date().toISOString();

    // Optimistic record with a placeholder shape that matches PublicParcel.
    const optimistic: ParcelRecord = {
      id: clientId,
      clientId,
      userId: 'self',
      address: input.address,
      barcodeType: input.barcodeType ?? 'UNKNOWN',
      deliveryStatus: 'pending',
      createdAt: now,
      updatedAt: now,
      sync: 'pending',
      ...(input.trackingNumber ? { trackingNumber: input.trackingNumber } : {}),
      ...(input.courierName ? { courierName: input.courierName } : {}),
      ...(input.recipientName ? { recipientName: input.recipientName } : {}),
      ...(input.recipientPhone ? { recipientPhone: input.recipientPhone } : {}),
      ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
      ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
      ...(input.notes ? { notes: input.notes } : {}),
      ...(input.scannedImageUrl ? { scannedImageUrl: input.scannedImageUrl } : {}),
    };
    dispatch(parcelsActions.optimisticInsert(optimistic));

    const net = await NetInfo.fetch();
    const online = net.isConnected && net.isInternetReachable !== false && !isPretendingOffline();

    if (!online) {
      await syncQueue.enqueue({
        kind: 'create_parcel',
        clientId,
        body: input,
        createdAt: Date.now(),
        attempts: 0,
      });
      return { id: clientId, queued: true };
    }

    try {
      const res = await parcelsApi.create(input);
      dispatch(parcelsActions.replaceClientId({ clientId, serverParcel: res.parcel }));
      // Fire-and-forget scan log; never blocks UI.
      if (scanMeta) {
        scansApi
          .record({
            parcelId: res.parcel.id,
            scanType: scanMeta.scanType,
            scanResult: 'success',
            ...(scanMeta.rawValue ? { rawValue: scanMeta.rawValue } : {}),
          })
          .catch((err) => logger.warn('scan-log', 'failed', err));
      }
      return { id: res.parcel.id, queued: false };
    } catch (err) {
      // Online attempt failed — enqueue for retry and keep optimistic record.
      const message = err instanceof ApiError ? err.message : 'Network error';
      logger.warn('parcel.create', 'falling back to queue', { message });
      await syncQueue.enqueue({
        kind: 'create_parcel',
        clientId,
        body: input,
        createdAt: Date.now(),
        attempts: 1,
        lastErrorAt: Date.now(),
        lastError: message,
      });
      void kickSync();
      return { id: clientId, queued: true };
    }
  };
}

export function fetchParcels(options: { refresh?: boolean; page?: number } = {}) {
  return async (dispatch: AppDispatch) => {
    dispatch(parcelsActions.fetchStarted({ mode: options.refresh ? 'refreshing' : 'loading' }));
    try {
      const page = options.page ?? 1;
      const res = await parcelsApi.list({ page, limit: 20 });
      dispatch(
        parcelsActions.fetchSucceeded({
          items: res.items,
          page: res.page,
          limit: res.limit,
          total: res.total,
          hasMore: res.hasMore,
          append: page > 1,
        })
      );
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not load parcels';
      dispatch(parcelsActions.fetchFailed(message));
    }
  };
}

export function deleteParcel(id: string) {
  return async (dispatch: AppDispatch): Promise<void> => {
    // Optimistic delete.
    dispatch(parcelsActions.remove(id));
    try {
      await parcelsApi.remove(id);
    } catch (err) {
      logger.warn('parcel.delete', 'failed', err);
      // No rollback for MVP — the user can refresh. Keeps the code simple
      // and prevents a flash of re-appearing row.
    }
  };
}

export function updateParcelStatus(
  id: string,
  status: 'pending' | 'out_for_delivery' | 'delivered' | 'failed' | 'returned'
) {
  return async (dispatch: AppDispatch, getState: () => RootState) => {
    const existing = getState().parcels.byId[id];
    if (!existing) return;
    // Optimistic.
    dispatch(parcelsActions.upsert({ ...existing, deliveryStatus: status }));
    try {
      const res = await parcelsApi.update(id, { deliveryStatus: status });
      dispatch(parcelsActions.upsert(res.parcel));
    } catch (err) {
      // Roll back on failure.
      dispatch(parcelsActions.upsert(existing));
      throw err;
    }
  };
}
