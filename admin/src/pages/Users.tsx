import { useCallback, useEffect, useState } from 'react';
import type { PublicUser } from '@route-buddy/contracts';
import { errorMessage } from '../api/client';
import { usersApi } from '../api/users.api';
import { Badge, type Tone } from '../components/Badge';
import { Button } from '../components/Button';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { Table, type Column } from '../components/Table';
import { formatDateShort, initials } from '../utils/format';

const PLAN_TONE: Record<'free' | 'premium', Tone> = { free: 'neutral', premium: 'success' };
const STATUS_TONE: Record<string, Tone> = {
  active: 'success',
  trialing: 'warning',
  past_due: 'warning',
  canceled: 'neutral',
  expired: 'neutral',
  inactive: 'neutral',
};

export default function Users() {
  const [items, setItems] = useState<PublicUser[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState<'' | 'free' | 'premium'>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Parameters<typeof usersApi.list>[0] = { page, limit };
      if (search.trim()) params.search = search.trim();
      if (planFilter) params.plan = planFilter;
      const res = await usersApi.list(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, planFilter]);

  useEffect(() => {
    load();
  }, [load]);

  async function onToggleDisabled(user: PublicUser & { disabled?: boolean }) {
    setBusyId(user.id);
    try {
      if (user.disabled) {
        await usersApi.enable(user.id);
      } else {
        await usersApi.disable(user.id);
      }
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const columns: Column<PublicUser & { disabled?: boolean }>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (u) => (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">
            {initials(u.fullName, u.email)}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-text">{u.fullName ?? '—'}</div>
            <div className="truncate text-xs text-muted">{u.email ?? '—'}</div>
          </div>
        </div>
      ),
    },
    { key: 'phone', header: 'Phone', render: (u) => <span className="tabular-nums">{u.phone ?? '—'}</span> },
    { key: 'role', header: 'Role', render: (u) => <Badge tone={u.role === 'admin' ? 'accent' : 'neutral'}>{u.role}</Badge> },
    { key: 'plan', header: 'Plan', render: (u) => <Badge tone={PLAN_TONE[u.subscriptionPlan]}>{u.subscriptionPlan}</Badge> },
    { key: 'status', header: 'Status', render: (u) => <Badge tone={STATUS_TONE[u.subscriptionStatus] ?? 'neutral'}>{u.subscriptionStatus}</Badge> },
    { key: 'created', header: 'Created', render: (u) => <span className="text-muted">{formatDateShort(u.createdAt)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (u) => (
        <Button
          size="sm"
          variant={u.disabled ? 'primary' : 'secondary'}
          loading={busyId === u.id}
          onClick={() => onToggleDisabled(u)}
        >
          {u.disabled ? 'Enable' : 'Disable'}
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Users"
        subtitle="Drivers and admins across Routing Buddy."
      />

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          placeholder="Search by name, email, or phone…"
          className="h-10 flex-1 min-w-[240px] rounded-md border border-border bg-white px-3 text-sm outline-none focus:border-accent"
        />
        <select
          value={planFilter}
          onChange={(e) => {
            setPage(1);
            setPlanFilter(e.target.value as typeof planFilter);
          }}
          className="h-10 rounded-md border border-border bg-white px-3 text-sm outline-none focus:border-accent"
        >
          <option value="">All plans</option>
          <option value="free">Free</option>
          <option value="premium">Premium</option>
        </select>
      </div>

      {error ? (
        <div className="mb-3 rounded-md border border-error-soft bg-error-soft px-4 py-2 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <Table
        rows={items as Array<PublicUser & { disabled?: boolean }>}
        columns={columns}
        getKey={(u) => u.id}
        loading={loading}
        emptyTitle="No users match this search"
      />

      <Pagination page={page} limit={limit} total={total} onChange={setPage} />
    </>
  );
}
