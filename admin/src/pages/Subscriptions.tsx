import { useCallback, useEffect, useState } from 'react';
import type { SubscriptionStatus } from '@route-buddy/contracts';
import { errorMessage } from '../api/client';
import { subscriptionsApi, type AdminSubscription } from '../api/subscriptions.api';
import { Badge, type Tone } from '../components/Badge';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { Table, type Column } from '../components/Table';
import { formatCentsUSD, formatDateShort } from '../utils/format';

const TONE: Record<SubscriptionStatus, Tone> = {
  active: 'success',
  trialing: 'warning',
  past_due: 'warning',
  canceled: 'neutral',
  expired: 'neutral',
  inactive: 'neutral',
};

export default function Subscriptions() {
  const [items, setItems] = useState<AdminSubscription[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<'' | SubscriptionStatus>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Parameters<typeof subscriptionsApi.list>[0] = { page, limit };
      if (status) params.status = status;
      const res = await subscriptionsApi.list(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, status]);

  useEffect(() => {
    load();
  }, [load]);

  const columns: Column<AdminSubscription>[] = [
    {
      key: 'user',
      header: 'User',
      render: (s) =>
        s.user ? (
          <div className="min-w-0">
            <div className="truncate text-sm text-text">{s.user.fullName ?? '—'}</div>
            <div className="truncate text-xs text-muted">{s.user.email ?? '—'}</div>
          </div>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    { key: 'plan', header: 'Plan', render: (s) => <Badge tone={s.plan === 'premium' ? 'success' : 'neutral'}>{s.plan}</Badge> },
    { key: 'status', header: 'Status', render: (s) => <Badge tone={TONE[s.status]}>{s.status}</Badge> },
    { key: 'provider', header: 'Provider', render: (s) => <span className="text-xs text-muted">{s.paymentProvider}</span> },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (s) => <span className="tabular-nums">{formatCentsUSD(s.amount)}</span>,
    },
    { key: 'started', header: 'Started', render: (s) => <span className="text-muted">{formatDateShort(s.startedAt)}</span> },
    { key: 'expires', header: 'Expires', render: (s) => <span className="text-muted">{formatDateShort(s.expiresAt)}</span> },
    {
      key: 'stripe',
      header: 'Stripe customer',
      render: (s) => (
        <code className="text-[11px] text-muted" title={s.providerCustomerId}>
          {s.providerCustomerId ? s.providerCustomerId.slice(0, 18) + '…' : '—'}
        </code>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Subscriptions" subtitle={`${total.toLocaleString()} total`} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value as typeof status);
          }}
          className="h-10 rounded-md border border-border bg-white px-3 text-sm outline-none focus:border-accent"
        >
          <option value="">All statuses</option>
          {(['active', 'trialing', 'past_due', 'canceled', 'expired', 'inactive'] as SubscriptionStatus[]).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {error ? (
        <div className="mb-3 rounded-md border border-error-soft bg-error-soft px-4 py-2 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <Table
        rows={items}
        columns={columns}
        getKey={(s) => s.id}
        loading={loading}
        emptyTitle="No subscriptions"
      />

      <Pagination page={page} limit={limit} total={total} onChange={setPage} />
    </>
  );
}
