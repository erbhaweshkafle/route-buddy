import axios, { type AxiosError, type AxiosRequestConfig } from 'axios';
import type { ApiEnvelope, SuccessEnvelope } from '@route-buddy/contracts';
import { adminAuth } from '../auth/adminAuth';

/**
 * Admin HTTP client.
 *
 * - Uses the Vite dev proxy so we can point at a relative `/api/v1` path.
 * - Attaches the admin access token from localStorage.
 * - On 401 clears the session and throws a marker error; App's <Guard />
 *   watches for this and bounces to /login.
 */

export const http = axios.create({
  baseURL: '/api/v1',
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.request.use((config) => {
  const token = adminAuth.getAccess();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (r) => r,
  (err: AxiosError) => {
    if (err.response?.status === 401) {
      adminAuth.clear();
      // Soft redirect — App/Guard handles the actual navigation so we keep
      // this layer free of router coupling.
      window.dispatchEvent(new Event('rb:auth:failed'));
    }
    throw err;
  }
);

function unwrap<T>(env: ApiEnvelope<T>): T {
  if (env.success) return (env as SuccessEnvelope<T>).data;
  throw new Error(env.message);
}

export async function apiGet<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await http.get<ApiEnvelope<T>>(path, config);
  return unwrap(res.data);
}
export async function apiPost<T>(path: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const res = await http.post<ApiEnvelope<T>>(path, body, config);
  return unwrap(res.data);
}
export async function apiPut<T>(path: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const res = await http.put<ApiEnvelope<T>>(path, body, config);
  return unwrap(res.data);
}
export async function apiDelete<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await http.delete<ApiEnvelope<T>>(path, config);
  return unwrap(res.data);
}

/**
 * Human-readable message for any axios error.
 * UI can render this directly without branching on error shape.
 */
export function errorMessage(err: unknown): string {
  const ax = err as AxiosError<{ message?: string; error?: string }>;
  if (ax?.response?.data?.message) return ax.response.data.message;
  if (ax?.message) return ax.message;
  return 'Unexpected error';
}
