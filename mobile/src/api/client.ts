import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import Constants from 'expo-constants';
import type { ApiEnvelope, SuccessEnvelope } from '@route-buddy/contracts';
import { logger } from '../utils/logger.js';
import { secureStorage } from '../utils/secureStorage.js';
import { normalizeError } from './error.js';

/**
 * Centralized HTTP client.
 *
 * Responsibilities:
 *   1. Attach the Authorization header from an in-memory access token.
 *   2. On 401, run a single-flight refresh and retry the original request.
 *   3. Unwrap the standard success envelope ({ success, data, message })
 *      so call sites receive `data` directly and never touch raw axios.
 *   4. Surface Deprecation / Sunset response headers once per endpoint per
 *      app session (consumer of our own versioning policy).
 *   5. Delegate all error shapes to normalizeError → ApiError.
 *
 * NOT responsible for:
 *   - Persisting refresh tokens (secureStorage owns that).
 *   - Navigating to Login on auth failure (AuthProvider listens for that
 *     via the onAuthFailed callback below).
 */

const BASE_URL =
  (Constants.expoConfig?.extra as { apiBaseUrl?: string } | undefined)?.apiBaseUrl ??
  'http://localhost:4000/api/v1';

logger.info('api', `base URL: ${BASE_URL}`);

// ─── In-memory session state ────────────────────────────────────────────────
let accessToken: string | null = null;
let refreshToken: string | null = null;
let onAuthFailedCb: (() => void) | null = null;

// Deprecation notices we've already logged (endpoint key).
const deprecationSeen = new Set<string>();

export function setAccessToken(token: string | null): void {
  accessToken = token;
}
export function getAccessToken(): string | null {
  return accessToken;
}
export function setRefreshToken(token: string | null): void {
  refreshToken = token;
}
export function getRefreshToken(): string | null {
  return refreshToken;
}
export function setOnAuthFailed(fn: (() => void) | null): void {
  onAuthFailedCb = fn;
}

// ─── Axios instance ─────────────────────────────────────────────────────────
export const http: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return config;
});

http.interceptors.response.use(
  (response) => {
    noteDeprecationHeader(response);
    return response;
  },
  // Error interceptor handles 401 refresh flow. Other errors propagate.
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      // Don't attempt refresh on the refresh endpoint itself.
      !originalRequest.url?.endsWith('/auth/refresh') &&
      !originalRequest.url?.endsWith('/auth/login') &&
      !originalRequest.url?.endsWith('/auth/register')
    ) {
      originalRequest._retry = true;
      try {
        const newAccess = await refreshOnce();
        originalRequest.headers.set('Authorization', `Bearer ${newAccess}`);
        return http.request(originalRequest);
      } catch (refreshErr) {
        // Refresh failed — hard logout.
        accessToken = null;
        refreshToken = null;
        await secureStorage.clearAll();
        onAuthFailedCb?.();
        throw refreshErr;
      }
    }

    throw error;
  }
);

// ─── Single-flight refresh ──────────────────────────────────────────────────
let refreshPromise: Promise<string> | null = null;

async function refreshOnce(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const token = refreshToken ?? (await secureStorage.getRefreshToken());
    if (!token) throw new Error('no_refresh_token');

    // Raw axios call (not `http`) so we skip the request interceptor that
    // would otherwise re-attach a stale access token.
    const res = await axios.post<ApiEnvelope<{ tokens: { accessToken: string; refreshToken: string; expiresIn: number } }>>(
      `${BASE_URL}/auth/refresh`,
      { refreshToken: token },
      { timeout: 15_000, headers: { 'Content-Type': 'application/json' } }
    );

    const body = res.data;
    if (!body.success) {
      throw new Error(body.error);
    }
    accessToken = body.data.tokens.accessToken;
    refreshToken = body.data.tokens.refreshToken;
    await secureStorage.setRefreshToken(refreshToken);
    logger.info('api', 'refreshed tokens');
    return accessToken;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

// ─── Deprecation header listener ────────────────────────────────────────────
function noteDeprecationHeader(response: AxiosResponse): void {
  const headers = response.headers ?? {};
  const deprecation = headers['deprecation'] ?? headers['Deprecation'];
  if (!deprecation) return;

  const key = `${response.config.method ?? 'GET'} ${response.config.url ?? ''}`;
  if (deprecationSeen.has(key)) return;
  deprecationSeen.add(key);

  logger.warn('api.deprecation', `Endpoint ${key} is deprecated`, {
    sunset: headers['sunset'] ?? headers['Sunset'] ?? null,
    link: headers['link'] ?? headers['Link'] ?? null,
  });
}

// ─── Typed request helpers ──────────────────────────────────────────────────
/**
 * Unwraps the standard success envelope. Throws ApiError on anything else.
 * All api/*.ts modules use these two helpers instead of touching axios.
 */
export async function apiGet<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
  try {
    const res = await http.get<ApiEnvelope<T>>(path, config);
    return unwrap(res.data);
  } catch (err) {
    throw normalizeError(err);
  }
}

export async function apiPost<T>(path: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
  try {
    const res = await http.post<ApiEnvelope<T>>(path, body, config);
    return unwrap(res.data);
  } catch (err) {
    throw normalizeError(err);
  }
}

export async function apiPut<T>(path: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
  try {
    const res = await http.put<ApiEnvelope<T>>(path, body, config);
    return unwrap(res.data);
  } catch (err) {
    throw normalizeError(err);
  }
}

export async function apiDelete<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
  try {
    const res = await http.delete<ApiEnvelope<T>>(path, config);
    return unwrap(res.data);
  } catch (err) {
    throw normalizeError(err);
  }
}

function unwrap<T>(env: ApiEnvelope<T>): T {
  if (env.success) {
    return (env as SuccessEnvelope<T>).data;
  }
  // Error envelope from a 2xx response is unusual but possible. Normalize.
  throw normalizeError({ response: { status: 200, data: env } });
}
