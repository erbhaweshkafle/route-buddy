import * as SecureStore from 'expo-secure-store';

/**
 * Thin wrapper over expo-secure-store for the one piece of data we must
 * never leak: the refresh token. Access tokens live in memory only.
 *
 * Keys are kept under a single namespace so we can nuke everything on
 * logout or corruption.
 */
const KEYS = {
  refreshToken: 'rb_refresh_token_v1',
  userIdHint: 'rb_last_user_hint_v1', // optional; helps splash UX
} as const;

export const secureStorage = {
  async getRefreshToken(): Promise<string | null> {
    return SecureStore.getItemAsync(KEYS.refreshToken);
  },
  async setRefreshToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(KEYS.refreshToken, token);
  },
  async clearRefreshToken(): Promise<void> {
    await SecureStore.deleteItemAsync(KEYS.refreshToken);
  },

  async getUserHint(): Promise<string | null> {
    return SecureStore.getItemAsync(KEYS.userIdHint);
  },
  async setUserHint(hint: string): Promise<void> {
    await SecureStore.setItemAsync(KEYS.userIdHint, hint);
  },
  async clearUserHint(): Promise<void> {
    await SecureStore.deleteItemAsync(KEYS.userIdHint);
  },

  async clearAll(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(KEYS.refreshToken),
      SecureStore.deleteItemAsync(KEYS.userIdHint),
    ]);
  },
};
