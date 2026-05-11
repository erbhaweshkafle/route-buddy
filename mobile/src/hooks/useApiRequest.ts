import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '@route-buddy/contracts';
import { normalizeError } from '../api/error.js';

export type ApiRequestState<T> =
  | { status: 'idle'; data: null; error: null }
  | { status: 'loading'; data: T | null; error: null }
  | { status: 'success'; data: T; error: null }
  | { status: 'error'; data: T | null; error: ApiError };

export interface UseApiRequestOptions<T> {
  auto?: boolean;
  initialData?: T | null;
}

/**
 * Minimal request hook: runs an async function, exposes the 4-state machine,
 * cancels on unmount. Screens use this for page-level data. Mutations that
 * should feel instant should use optimistic local state + imperative calls.
 */
export function useApiRequest<T>(
  fn: () => Promise<T>,
  { auto = true, initialData = null }: UseApiRequestOptions<T> = {}
) {
  const [state, setState] = useState<ApiRequestState<T>>(
    initialData !== null
      ? { status: 'success', data: initialData, error: null }
      : { status: 'idle', data: null, error: null }
  );
  const mountedRef = useRef(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const run = useCallback(async () => {
    setState((prev) => ({ status: 'loading', data: prev.data, error: null }));
    try {
      const data = await fnRef.current();
      if (mountedRef.current) setState({ status: 'success', data, error: null });
      return data;
    } catch (err) {
      const norm = err instanceof ApiError ? err : normalizeError(err);
      if (mountedRef.current) setState((prev) => ({ status: 'error', data: prev.data, error: norm }));
      throw norm;
    }
  }, []);

  useEffect(() => {
    if (auto) {
      run().catch(() => {
        /* state already reflects error */
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { ...state, run };
}
