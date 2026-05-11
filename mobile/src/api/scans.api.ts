import type { CreateScanRequest, Scan } from '@route-buddy/contracts';
import { apiPost } from './client.js';

/**
 * Scans are a fire-and-forget log. The UI never waits on this — we
 * dispatch it asynchronously after a successful scan save and ignore
 * failures (the parcel itself is the source of truth).
 */
export const scansApi = {
  record(body: CreateScanRequest): Promise<{ scan: Scan }> {
    return apiPost<{ scan: Scan }>('/scans', body);
  },
};
