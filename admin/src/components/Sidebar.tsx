import { NavLink } from 'react-router-dom';

const LINKS: { to: string; label: string; icon: string }[] = [
  { to: '/',              label: 'Dashboard',     icon: '◐' },
  { to: '/users',         label: 'Users',         icon: '◉' },
  { to: '/parcels',       label: 'Parcels',       icon: '▦' },
  { to: '/subscriptions', label: 'Subscriptions', icon: '✦' },
  { to: '/ads',           label: 'Ads',           icon: '◩' },
  { to: '/logs',          label: 'Logs',          icon: '⎘' },
];

export function Sidebar({ onLogout, email }: { onLogout: () => void; email?: string }) {
  return (
    <aside className="hidden h-screen w-60 shrink-0 flex-col border-r border-border bg-white md:flex">
      {/* Brand */}
      <div className="flex items-center gap-3 border-b border-border px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-sm font-bold text-white">
          RB
        </div>
        <div>
          <div className="text-sm font-semibold leading-none">Routing Buddy</div>
          <div className="mt-1 text-xs text-muted">Admin</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4">
        <ul className="space-y-0.5">
          {LINKS.map((l) => (
            <li key={l.to}>
              <NavLink
                to={l.to}
                end={l.to === '/'}
                className={({ isActive }) =>
                  [
                    'group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-accent-soft text-accent'
                      : 'text-muted hover:bg-canvas hover:text-text',
                  ].join(' ')
                }
              >
                <span className="w-4 text-center">{l.icon}</span>
                <span>{l.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer */}
      <div className="border-t border-border px-5 py-4">
        {email ? (
          <div className="truncate text-xs text-muted" title={email}>
            {email}
          </div>
        ) : null}
        <button
          onClick={onLogout}
          className="mt-2 text-xs font-semibold text-accent hover:underline"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
