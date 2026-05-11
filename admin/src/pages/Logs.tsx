import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../api/client';
import { logsApi, type ActivityLog } from '../api/logs.api';
import { Badge } from '../components/Badge';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { Table, type Column } from '../components/Table';
import { formatRelative } from '../utils/format';

const ACTION_PRESETS = [
  '',
  'user.login',
  'user.logout',
  'parcel.create',
  'route.generate',
  'subscription.upgrade',
] as const;

export default function Logs() {
  const [items, setItems] = useState<ActivityLog[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  const [total, setTotal] = useState(0);
  const [action, setAction] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Parameters<typeof logsApi.list>[0] = { page, limit };
      if (action) params.action = action;
      const res = await logsApi.list(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, action]);

  useEffect(() => {
    load();
  }, [load]);

  const columns: Column<ActivityLog>[] = [
    {
      key: 'action',
      header: 'Action',
      render: (l) => <Badge tone="neutral">{l.action}</Badge>,
    },
    {
      key: 'user',
      header: 'User',
      render: (l) => <span className="font-mono text-xs text-muted">{l.user_id ? l.user_id.slice(-10) : 'system'}</span>,
    },
    {
      key: 'metadata',
      header: 'Metadata',
      render: (l) => {
        const meta = l.metadata ?? {};
        const keys = Object.keys(meta);
        if (keys.length === 0) return <span className="text-muted">—</span>;
        return (
          <code className="text-[11px] text-muted">
            {keys
              .slice(0, 3)
              .map((k) => `${k}=${JSON.stringify(meta[k])}`)
              .join(' ')}
          </code>
        );
      },
    },
    { key: 'ip', header: 'IP', render: (l) => <span className="tabular-nums text-xs text-muted">{l.ip_address ?? '—'}</span> },
    {
      key: 'when',
      header: 'When',
      align: 'right',
      render: (l) => <span className="text-xs text-muted">{formatRelative(l.created_at)}</span>,
    },
  ];

  return (
    <>
      <PageHeader title="Logs" subtitle={`${total.toLocaleString()} events`} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select
          value={action}
          onChange={(e) => {
            setPage(1);
            setAction(e.target.value);
          }}
          className="h-10 rounded-md border border-border bg-white px-3 text-sm outline-none focus:border-accent"
        >
          {ACTION_PRESETS.map((a) => (
            <option key={a || 'all'} value={a}>
              {a || 'All actions'}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <div className="mb-3 rounded-md border border-error-soft bg-error-soft px-4 py-2 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <Table rows={items} columns={columns} getKey={(l) => l.id} loading={loading} emptyTitle="No logs" />

      <Pagination page={page} limit={limit} total={total} onChange={setPage} />
    </>
  );
}
