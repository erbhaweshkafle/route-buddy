import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { ApiError, type AuthResponse, type LoginRequest, type RegisterRequest, type VerifyOtpRequest, type SendOtpResponse } from '@route-buddy/contracts';
import {
  setAccessToken,
  setOnAuthFailed,
  setRefreshToken,
} from '../../api/client.js';
import { authApi } from '../../api/auth.api.js';
import { usersApi } from '../../api/users.api.js';
import { authActions } from '../../store/slices/auth.slice.js';
import { userActions } from '../../store/slices/user.slice.js';
import { useAppDispatch } from '../../store/hooks.js';
import { secureStorage } from '../../utils/secureStorage.js';
import { logger } from '../../utils/logger.js';

/**
 * Owns the full auth lifecycle:
 *   - bootstrap on mount (try refresh token from SecureStore)
 *   - expose typed sign-in methods
 *   - keep Redux (auth + user slices) and the in-memory token cache
 *     in lockstep
 *   - react to the axios interceptor's onAuthFailed signal by hard-kicking
 *     the user back to guest
 *
 * Screens do NOT touch secureStorage or client tokens directly. They call
 * the methods on `useAuthMethods()`.
 */

interface AuthMethods {
  register: (input: RegisterRequest) => Promise<void>;
  login: (input: LoginRequest) => Promise<void>;
  sendOtp: (phone: string) => Promise<SendOtpResponse>;
  verifyOtp: (input: VerifyOtpRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthMethods | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();

  const applyAuthResponse = useCallback(
    async (res: AuthResponse) => {
      setAccessToken(res.tokens.accessToken);
      setRefreshToken(res.tokens.refreshToken);
      await secureStorage.setRefreshToken(res.tokens.refreshToken);
      if (res.user.email) await secureStorage.setUserHint(res.user.email);
      dispatch(userActions.setCurrent(res.user));
      dispatch(authActions.setStatus('authed'));
    },
    [dispatch]
  );

  const hardLogout = useCallback(async () => {
    setAccessToken(null);
    setRefreshToken(null);
    await secureStorage.clearAll();
    dispatch(userActions.clear());
    dispatch(authActions.setStatus('guest'));
  }, [dispatch]);

  // Wire the axios interceptor → store hook exactly once.
  useEffect(() => {
    setOnAuthFailed(() => {
      logger.info('auth', 'axios signaled auth failure — forcing guest');
      dispatch(userActions.clear());
      dispatch(authActions.setStatus('guest'));
    });
    return () => setOnAuthFailed(null);
  }, [dispatch]);

  // Bootstrap on mount: try the stored refresh token → get user.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const storedRefresh = await secureStorage.getRefreshToken();
        if (!storedRefresh) {
          if (!cancelled) dispatch(authActions.setStatus('guest'));
          return;
        }
        setRefreshToken(storedRefresh);
        // Tell the interceptor to treat the next 401 as refreshable — but
        // we need to proactively refresh here to hydrate the access token.
        const res = await authApi.refresh(storedRefresh);
        if (cancelled) return;
        setAccessToken(res.tokens.accessToken);
        setRefreshToken(res.tokens.refreshToken);
        await secureStorage.setRefreshToken(res.tokens.refreshToken);
        // Hydrate the current user.
        const profile = await usersApi.getProfile();
        if (cancelled) return;
        dispatch(userActions.setCurrent(profile.user));
        dispatch(authActions.setStatus('authed'));
      } catch (err) {
        logger.info('auth', 'bootstrap refresh failed', err);
        if (!cancelled) await hardLogout();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dispatch, hardLogout]);

  const methods = useMemo<AuthMethods>(
    () => ({
      async register(input) {
        dispatch(authActions.setStatus('authing'));
        dispatch(authActions.setError(null));
        try {
          const res = await authApi.register(input);
          await applyAuthResponse(res);
        } catch (err) {
          const message = err instanceof ApiError ? err.message : 'Could not register';
          dispatch(authActions.setError(message));
          dispatch(authActions.setStatus('guest'));
          throw err;
        }
      },
      async login(input) {
        dispatch(authActions.setStatus('authing'));
        dispatch(authActions.setError(null));
        try {
          const res = await authApi.login(input);
          await applyAuthResponse(res);
        } catch (err) {
          const message = err instanceof ApiError ? err.message : 'Could not sign in';
          dispatch(authActions.setError(message));
          dispatch(authActions.setStatus('guest'));
          throw err;
        }
      },
      async sendOtp(phone) {
        return authApi.sendOtp({ phone });
      },
      async verifyOtp(input) {
        dispatch(authActions.setStatus('authing'));
        dispatch(authActions.setError(null));
        try {
          const res = await authApi.verifyOtp(input);
          await applyAuthResponse(res);
        } catch (err) {
          const message = err instanceof ApiError ? err.message : 'Could not verify code';
          dispatch(authActions.setError(message));
          dispatch(authActions.setStatus('guest'));
          throw err;
        }
      },
      async logout() {
        dispatch(authActions.setStatus('loggingOut'));
        try {
          await authApi.logout();
        } catch (err) {
          // Log but don't block — we still nuke local state.
          logger.warn('auth', 'logout API failed', err);
        } finally {
          await hardLogout();
        }
      },
      async refreshProfile() {
        const { user } = await usersApi.getProfile();
        dispatch(userActions.setCurrent(user));
      },
    }),
    [applyAuthResponse, dispatch, hardLogout]
  );

  return <AuthContext.Provider value={methods}>{children}</AuthContext.Provider>;
}

export function useAuthMethods(): AuthMethods {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthMethods must be used inside <AuthProvider>');
  return ctx;
}
