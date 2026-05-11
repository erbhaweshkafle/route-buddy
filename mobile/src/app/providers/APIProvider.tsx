import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { authApi } from '../../api/auth.api.js';
import { subscriptionsApi } from '../../api/subscriptions.api.js';
import { usersApi } from '../../api/users.api.js';

/**
 * APIProvider exposes the typed endpoint groups as a single injected
 * context. Screens never import api/*.ts directly — they go through
 * `useApi()`. This:
 *   - makes endpoint mocking in tests trivial (swap the provider value)
 *   - means a future refactor of the transport layer requires zero screen
 *     changes
 */

export interface ApiClients {
  auth: typeof authApi;
  users: typeof usersApi;
  subscriptions: typeof subscriptionsApi;
}

const defaultClients: ApiClients = {
  auth: authApi,
  users: usersApi,
  subscriptions: subscriptionsApi,
};

const APIContext = createContext<ApiClients>(defaultClients);

export function APIProvider({
  children,
  clients,
}: {
  children: ReactNode;
  clients?: Partial<ApiClients>;
}) {
  const merged = useMemo<ApiClients>(
    () => ({ ...defaultClients, ...clients }),
    [clients]
  );
  return <APIContext.Provider value={merged}>{children}</APIContext.Provider>;
}

export function useApi(): ApiClients {
  return useContext(APIContext);
}
