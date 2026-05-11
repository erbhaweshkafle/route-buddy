import { useEffect, useState } from 'react';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { syncQueue } from '../sync/queue.js';
import { useAppSelector } from '../store/hooks.js';
import { isPretendingOffline } from '../sync/SyncManager.js';

/**
 * Thin hook exposing the signals the UI needs to render a "syncing / offline /
 * N queued" badge. Polls the queue size on a cheap interval because the
 * manager doesn't broadcast counts.
 */
export function useSyncStatus() {
  const [online, setOnline] = useState(true);
  const [queued, setQueued] = useState(0);
  const pendingCount = useAppSelector(
    (s) => s.parcels.ids.filter((id) => s.parcels.byId[id]?.sync === 'pending').length
  );

  useEffect(() => {
    let active = true;
    const unsub = NetInfo.addEventListener((state: NetInfoState) => {
      if (!active) return;
      setOnline(Boolean(state.isConnected && state.isInternetReachable !== false));
    });
    NetInfo.fetch().then((s) => {
      if (!active) return;
      setOnline(Boolean(s.isConnected && s.isInternetReachable !== false));
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const tick = async () => {
      const n = await syncQueue.size();
      if (active) setQueued(n);
    };
    tick();
    const id = setInterval(tick, 2000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const effectivelyOnline = online && !isPretendingOffline();
  return {
    online: effectivelyOnline,
    queued,
    pendingCount,
    isOffline: !effectivelyOnline,
    pretendOffline: isPretendingOffline(),
  };
}
