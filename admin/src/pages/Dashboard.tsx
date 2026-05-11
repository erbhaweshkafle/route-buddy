import { useEffect, useState } from 'react';
import { analyticsApi, type AnalyticsSummary } from '../api/analytics.api';
import { errorMessage } from '../api/client';
import { Badge } from '../components/Badge';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';

const STATUS_ORDER: Array<{ key: string; label: string }> = [
  { key: 'pending', label: 'Pending' },
  { key: 'out_for_delivery', label: 'Out for delivery' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'failed', label: 'Failed' },
  { key: 'returned', label: 'Returned' },
];

export default function Dashboard() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const s = await analyticsApi.summary();
        if (active) setSummary(s);
      } catch (err) {
        if (active) setError(errorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Realtime snapshot of the Routing Buddy system."
      />

      {error ? (
        <div className="mb-6 rounded-md border border-error-soft bg-error-soft px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Users"
          value={loading ? '—' : summary!.kpis.totalUsers}
          sub={loading ? undefined : `${summary!.kpis.freeUsers} free • ${summary!.kpis.premiumUsers} premium`}
          icon="◉"
        />
        <StatCard
          label="Total Parcels"
          value={loading ? '—' : summary!.kpis.totalParcels}
          sub={loading ? undefined : `${summary!.kpis.parcelsLast7Days} in last 7 days`}
          icon="▦"
        />
        <StatCard
          label="Active Subs"
          value={loading ? '—' : summary!.kpis.activeSubscriptions}
          sub={loading ? undefined : `${summary!.kpis.trialingSubscriptions} trialing`}
          icon="✦"
        />
        <StatCard
          label="MRR"
          value={loading ? '—' : `$${summary!.kpis.mrrUsd}`}
          sub={loading ? undefined : 'Active premium × $29/mo'}
          accent
          icon="$"
        />
      </div>

      {/* Delivery status breakdown + daily login series */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Deliveries by status">
          {loading ? (
            <div className="text-sm text-muted">Loading…</div>
          ) : (
            <ul className="space-y-3">
              {STATUS_ORDER.map((s) => {
                const count = summary?.parcelsByStatus[s.key] ?? 0;
                const total = summary?.kpis.totalParcels ?? 0;
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                  <li key={s.key}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-text">{s.label}</span>
                      <span className="tabular-nums text-muted">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-canvas">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card
          title="Daily logins"
          action={<Badge tone="neutral">last 30 days</Badge>}
        >
          {loading ? (
            <div className="text-sm text-muted">Loading…</div>
          ) : summary!.series.points.length === 0 ? (
            <div className="text-sm text-muted">No login activity recorded yet.</div>
          ) : (
            <MiniBars points={summary!.series.points} />
          )}
        </Card>
      </div>
    </>
  );
}

/**
 * Tiny inline sparkline-bar. Avoids pulling a charts library for 30 ints.
 */
function MiniBars({ points }: { points: Array<{ day: string; count: number }> }) {
  const max = Math.max(1, ...points.map((p) => p.count));
  return (
    <div className="flex h-32 items-end gap-1">
      {points.map((p) => (
        <div key={p.day} className="group flex flex-1 flex-col items-center">
          <div
            className="w-full rounded-sm bg-accent/80 transition-colors group-hover:bg-accent"
            style={{ height: `${(p.count / max) * 100}%` }}
            title={`${p.day}: ${p.count}`}
          />
        </div>
      ))}
    </div>
  );
}
