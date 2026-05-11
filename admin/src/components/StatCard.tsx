import type { ReactNode } from 'react';

export interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
  icon?: ReactNode;
}

export function StatCard({ label, value, sub, accent, icon }: StatCardProps) {
  return (
    <div
      className={[
        'rounded-xl border bg-white p-5 shadow-card',
        accent ? 'border-accent/30' : 'border-border',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</div>
          <div className="mt-2 text-3xl font-bold leading-none text-text">{value}</div>
          {sub ? <div className="mt-2 text-xs text-muted">{sub}</div> : null}
        </div>
        {icon ? (
          <div
            className={[
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-lg',
              accent ? 'bg-accent-soft text-accent' : 'bg-canvas text-muted',
            ].join(' ')}
          >
            {icon}
          </div>
        ) : null}
      </div>
    </div>
  );
}
