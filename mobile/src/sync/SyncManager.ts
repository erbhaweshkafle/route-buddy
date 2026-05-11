import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { ApiError } from '@route-buddy/contracts';
import { parcelsApi } from '../api/parcels.api.js';
import { store } from '../store/index.js';
import { parcelsActions } from '../store/slices/parcels.slice.js';
import { uiActions } from '../store/slices/ui.slice.js';
import { logger } from '../utils/logger.js';
import { syncQueue, type SyncTask } from './queue.js';

/**
 * Drains the offline queue whenever we have connectivity.
 *
 * Design:
 *   - Single-flight: one drain in flight at a time (`draining` flag).
 *   - Reacts to NetInfo transitions and to an in-app "pretend offline" toggle
 *     (see `setPretendOffline`). The manager treats either offline source
 *     the same way.
 *   - Task failures are annotated and left in the queue — next drain retries.
 *     Hard 4xx failures that can't be retried (400 VALIDATION_ERROR) drop the
 *     task and mark the parcel sync=failed so the UI can offer manual retry.
 *   - Never throws into app code. Surfaces outcomes via the toast slice.
 */

let draining = false;
let unsubNetInfo: (() => void) | null = null;
let pretendOffline = false;

export function setPretendOffline(value: boolean): void {
  pretendOffline = value;
  if (!pretendOffline) {
    // Flip back to online — kick a drain.
    void drainOnce();
  }
}

export function isPretendingOffline(): boolean {
  return pretendOffline;
}

export function startSyncManager(): void {
  if (unsubNetInfo) return;
  unsubNetInfo = NetInfo.addEventListener(onNetChange);
  // Attempt an initial drain on start.
  void drainOnce();
}

export function stopSyncManager(): void {
  unsubNetInfo?.();
  unsubNetInfo = null;
}

function onNetChange(state: NetInfoState): void {
  if (state.isConnected && state.isInternetReachable !== false) {
    void drainOnce();
  }
}

async function canReachNetwork(): Promise<boolean> {
  if (pretendOffline) return false;
  const net = await NetInfo.fetch();
  return Boolean(net.isConnected && net.isInternetReachable !== false);
}

async function drainOnce(): Promise<void> {
  if (draining) return;
  draining = true;
  try {
    const tasks = await syncQueue.peek();
    if (tasks.length === 0) return;
    if (!(await canReachNetwork())) return;

    logger.info('sync', `draining ${tasks.length} queued task(s)`);

    let flushed = 0;
    let retried = 0;
    let failedHard = 0;

    for (const task of tasks) {
      const outcome = await runTask(task);
      if (outcome === 'done') flushed++;
      else if (outcome === 'failed_hard') failedHard++;
      else retried++;
    }

    if (flushed > 0) {
      store.dispatch(
        uiActions.showToast({
          kind: 'success',
          message: `${flushed} parcel${flushed === 1 ? '' : 's'} synced`,
        })
      );
    }
    if (failedHard > 0) {
      store.dispatch(
        uiActions.showToast({
          kind: 'error',
          message: `${failedHard} parcel${failedHard === 1 ? '' : 's'} could not sync`,
        })
      );
    }
    logger.info('sync', 'drain complete', { flushed, retried, failedHard });
  } finally {
    draining = false;
  }
}

/**
 * Kicks an immediate drain, used by screens that just queued something
 * and want the fastest possible reconciliation.
 */
export async function kickSync(): Promise<void> {
  await drainOnce();
}

async function runTask(task: SyncTask): Promise<'done' | 'retry' | 'failed_hard'> {
  switch (task.kind) {
    case 'create_parcel': {
      try {
        const res = await parcelsApi.create(task.body);
        store.dispatch(
          parcelsActions.replaceClientId({
            clientId: task.clientId,
            serverParcel: res.parcel,
          })
        );
        await syncQueue.remove(task.clientId);
        return 'done';
      } catch (err) {
        const e = err instanceof ApiError ? err : new ApiError({
          status: 0, code: 'INTERNAL_ERROR', message: 'Unknown sync error',
        });

        // 4xx (except 401, which the axios interceptor already handles) is
        // a permanent failure — don't retry forever on invalid data.
        const retryable = e.status === 0 || e.status >= 500 || e.status === 401;
        if (!retryable) {
          store.dispatch(
            parcelsActions.markSyncFailed({
              clientId: task.clientId,
              error: e.message,
            })
          );
          await syncQueue.remove(task.clientId);
          return 'failed_hard';
        }
        await syncQueue.markFailure(task.clientId, e.message);
        return 'retry';
      }
    }
  }
}
