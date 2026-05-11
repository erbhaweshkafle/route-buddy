import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CreateParcelRequest } from '@route-buddy/contracts';

/**
 * Persistent offline queue, stored as a single JSON array under one key.
 *
 * Each entry is a task the SyncManager will retry on the next connection
 * window. For Step 6b we only queue parcel creations — the demo-critical
 * offline scenario. Updates/deletes online-only for now; easy to extend.
 *
 * Storage schema:
 *   [{ kind: 'create_parcel', clientId, body, attempts, lastErrorAt? }]
 *
 * The clientId is the same UUID used in the Redux optimisticInsert so we
 * can reconcile the two when the server id comes back.
 */

const KEY = 'rb_sync_queue_v1';

export type SyncTask =
  | {
      kind: 'create_parcel';
      clientId: string;
      body: CreateParcelRequest;
      createdAt: number;
      attempts: number;
      lastErrorAt?: number;
      lastError?: string;
    };

async function readAll(): Promise<SyncTask[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

async function writeAll(tasks: SyncTask[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(tasks));
}

export const syncQueue = {
  async enqueue(task: SyncTask): Promise<void> {
    const all = await readAll();
    all.push(task);
    await writeAll(all);
  },

  async peek(): Promise<SyncTask[]> {
    return readAll();
  },

  async remove(clientId: string): Promise<void> {
    const all = await readAll();
    await writeAll(all.filter((t) => t.clientId !== clientId));
  },

  async markFailure(clientId: string, message: string): Promise<void> {
    const all = await readAll();
    const idx = all.findIndex((t) => t.clientId === clientId);
    if (idx >= 0) {
      const existing = all[idx];
      if (existing) {
        all[idx] = {
          ...existing,
          attempts: existing.attempts + 1,
          lastErrorAt: Date.now(),
          lastError: message,
        };
      }
      await writeAll(all);
    }
  },

  async size(): Promise<number> {
    const all = await readAll();
    return all.length;
  },

  async clear(): Promise<void> {
    await AsyncStorage.removeItem(KEY);
  },
};
