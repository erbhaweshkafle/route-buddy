import { useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { adminAuth } from '../auth/adminAuth';
import { Sidebar } from '../components/Sidebar';

export function AdminLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const user = adminAuth.getUser();

  function onLogout() {
    adminAuth.clear();
    navigate('/login', { replace: true });
  }

  return (
    <div className="flex h-screen bg-canvas">
      <Sidebar onLogout={onLogout} email={user?.email} />
      <main className="flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
