import { useCallback, useEffect, useState } from 'react';
import type { DeliveryStatus } from '@route-buddy/contracts';
import { errorMessage } from '../api/client';
import { parcelsApi, type AdminParcel } from '../api/parcels.api';
import { Badge, type Tone } from '../components/Badge';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { Table, type Column } from '../components/Table';
import { formatRelative } from '../utils/format';

const STATUS_TONE: Record<DeliveryStatus, Tone> = {
  pending: 'neutral',
  out_for_delivery: 'accent',
  delivered: 'success',
  failed: 'error',
  returned: 'warning',
};

const STATUS_LABEL: Record<DeliveryStatus, string> = {
  pending: 'Pending',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  failed: 'Failed',
  returned: 'Returned',
};

export default function Parcels() {
  const [items, setItems] = useState<AdminParcel[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<'' | DeliveryStatus>('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Parameters<typeof parcelsApi.list>[0] = { page, limit };
      if (status) params.status = status;
      if (search.trim()) params.search = search.trim();
      const res = await parcelsApi.list(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, status, search]);

  useEffect(() => {
    load();
  }, [load]);

  const columns: Column<AdminParcel>[] = [
    {
      key: 'tracking',
      header: 'Tracking',
      render: (p) => (
        <span className="font-mono text-xs text-text">{p.trackingNumber ?? '—'}</span>
      ),
    },
    { key: 'courier', header: 'Courier', render: (p) => <span className="text-muted">{p.courierName ?? '—'}</span> },
    {
      key: 'recipient',
      header: 'Recipient',
      render: (p) => (
        <div className="min-w-0">
          <div className="truncate text-sm text-text">{p.recipientName ?? '—'}</div>
          <div className="truncate text-xs text-muted">{p.address}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <Badge tone={STATUS_TONE[p.deliveryStatus]}>{STATUS_LABEL[p.deliveryStatus]}</Badge>,
    },
    {
      key: 'user',
      header: 'Driver',
      render: (p) =>
        p.user ? (
          <div className="min-w-0">
            <div className="truncate text-sm text-text">{p.user.fullName ?? '—'}</div>
            <div className="truncate text-xs text-muted">{p.user.email ?? '—'}</div>
          </div>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'created',
      header: 'Created',
      align: 'right',
      render: (p) => <span className="text-xs text-muted">{formatRelative(p.createdAt)}</span>,
    },
  ];

  return (
    <>
      <PageHeader title="Parcels" subtitle={`${total.toLocaleString()} total`} />

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          placeholder="Search tracking, recipient, or address…"
          className="h-10 flex-1 min-w-[240px] rounded-md border border-border bg-white px-3 text-sm outline-none focus:border-accent"
        />
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value as typeof status);
          }}
          className="h-10 rounded-md border border-border bg-white px-3 text-sm outline-none focus:border-accent"
        >
          <option value="">All statuses</option>
          {(Object.keys(STATUS_LABEL) as DeliveryStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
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
        getKey={(p) => p.id}
        loading={loading}
        emptyTitle="No parcels yet"
        emptyBody="Drivers haven't scanned anything matching this filter."
      />

      <Pagination page={page} limit={limit} total={total} onChange={setPage} />
    </>
  );
}
