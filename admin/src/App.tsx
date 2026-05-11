import { useEffect, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { adminAuth } from './auth/adminAuth';
import { AdminLayout } from './layout/AdminLayout';
import Ads from './pages/Ads';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Logs from './pages/Logs';
import Parcels from './pages/Parcels';
import Subscriptions from './pages/Subscriptions';
import Users from './pages/Users';

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  // Listen for client.ts's auth-failed signal and bounce to /login.
  useEffect(() => {
    const onFailed = () => {
      if (location.pathname !== '/login') {
        navigate('/login', { replace: true });
      }
    };
    window.addEventListener('rb:auth:failed', onFailed);
    return () => window.removeEventListener('rb:auth:failed', onFailed);
  }, [location.pathname, navigate]);

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <RequireAdmin>
            <AdminLayout>
              <Dashboard />
            </AdminLayout>
          </RequireAdmin>
        }
      />
      <Route
        path="/users"
        element={
          <RequireAdmin>
            <AdminLayout>
              <Users />
            </AdminLayout>
          </RequireAdmin>
        }
      />
      <Route
        path="/parcels"
        element={
          <RequireAdmin>
            <AdminLayout>
              <Parcels />
            </AdminLayout>
          </RequireAdmin>
        }
      />
      <Route
        path="/subscriptions"
        element={
          <RequireAdmin>
            <AdminLayout>
              <Subscriptions />
            </AdminLayout>
          </RequireAdmin>
        }
      />
      <Route
        path="/ads"
        element={
          <RequireAdmin>
            <AdminLayout>
              <Ads />
            </AdminLayout>
          </RequireAdmin>
        }
      />
      <Route
        path="/logs"
        element={
          <RequireAdmin>
            <AdminLayout>
              <Logs />
            </AdminLayout>
          </RequireAdmin>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function RequireAdmin({ children }: { children: ReactNode }) {
  if (!adminAuth.isAuthed()) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}
