import { useAppSelector } from '../store/hooks.js';

/**
 * Convenience selector for screens that only care about the combined
 * auth + user snapshot.
 */
export function useAuth() {
  const status = useAppSelector((s) => s.auth.status);
  const error = useAppSelector((s) => s.auth.error);
  const user = useAppSelector((s) => s.user.current);
  return {
    status,
    error,
    user,
    isAuthed: status === 'authed' && !!user,
    isGuest: status === 'guest',
    isBootstrapping: status === 'bootstrapping',
  };
}
