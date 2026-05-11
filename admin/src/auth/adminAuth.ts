import type { PublicUser } from '@route-buddy/contracts';

/**
 * Admin auth = lightweight localStorage state.
 *
 * Storage keys:
 *   rb_admin_access   — JWT access token
 *   rb_admin_refresh  — JWT refresh token (used only on explicit 401 path)
 *   rb_admin_user     — JSON-encoded PublicUser for instant UI hydration
 *
 * We don't run a full refresh interceptor: the admin app is short-lived,
 * access tokens live 15min, and the common path is "reload, log in again."
 * If an access token expires mid-session, the API layer surfaces the 401
 * and the Guard component pops back to Login.
 */

const K = {
  access: 'rb_admin_access',
  refresh: 'rb_admin_refresh',
  user: 'rb_admin_user',
} as const;

export const adminAuth = {
  getAccess(): string | null {
    return localStorage.getItem(K.access);
  },
  getRefresh(): string | null {
    return localStorage.getItem(K.refresh);
  },
  getUser(): PublicUser | null {
    const raw = localStorage.getItem(K.user);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PublicUser;
    } catch {
      return null;
    }
  },
  setSession(user: PublicUser, access: string, refresh: string): void {
    localStorage.setItem(K.access, access);
    localStorage.setItem(K.refresh, refresh);
    localStorage.setItem(K.user, JSON.stringify(user));
  },
  clear(): void {
    localStorage.removeItem(K.access);
    localStorage.removeItem(K.refresh);
    localStorage.removeItem(K.user);
  },
  isAuthed(): boolean {
    return !!this.getAccess() && this.getUser()?.role === 'admin';
  },
};
