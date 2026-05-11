import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AuthResponse } from '@route-buddy/contracts';
import { apiPost, errorMessage } from '../api/client';
import { adminAuth } from '../auth/adminAuth';
import { Button } from '../components/Button';

/**
 * Admin login: POST /auth/login + role guard.
 *
 * Driver accounts are politely rejected client-side. The backend will also
 * 403 on any /admin/* call, but this gives a cleaner dead-end.
 */
export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@routebuddy.app');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (adminAuth.isAuthed()) navigate('/', { replace: true });
  }, [navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiPost<AuthResponse>('/auth/login', { email, password });
      if (res.user.role !== 'admin') {
        setError('This account is not an admin.');
        return;
      }
      adminAuth.setSession(res.user, res.tokens.accessToken, res.tokens.refreshToken);
      navigate('/', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-lg font-bold text-white">
            RB
          </div>
          <div className="text-center">
            <h1 className="text-xl font-bold">Routing Buddy</h1>
            <p className="text-sm text-muted">Admin console</p>
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-xl border border-border bg-white p-6 shadow-card"
        >
          <Field label="Email">
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </Field>

          <Field label="Password">
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </Field>

          {error ? <div className="text-xs font-medium text-error">{error}</div> : null}

          <Button type="submit" loading={submitting} className="w-full">
            Sign in
          </Button>

          <div className="rounded-md border border-border bg-canvas p-3 text-xs text-muted">
            <div className="font-semibold text-text">Seeded credentials</div>
            <div className="mt-1">
              <code className="text-[11px]">admin@routebuddy.app / admin123</code>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-muted">{label}</span>
      {children}
    </label>
  );
}
