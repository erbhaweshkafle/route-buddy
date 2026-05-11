import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Ad, CreateAdRequest } from '@route-buddy/contracts';
import { errorMessage } from '../api/client';
import { adsApi } from '../api/ads.api';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { Table, type Column } from '../components/Table';
import { formatDateShort } from '../utils/format';

export default function Ads() {
  const [items, setItems] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create-ad form state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [placement, setPlacement] = useState<'banner' | 'startup_overlay'>('banner');
  const [priority, setPriority] = useState<number>(10);
  const [active, setActive] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adsApi.list({ limit: 50 });
      setItems(res.items);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const payload: CreateAdRequest = {
        title: title.trim(),
        placement,
        priority,
        active,
      };
      if (body.trim()) payload.body = body.trim();
      if (ctaLabel.trim()) payload.ctaLabel = ctaLabel.trim();
      if (ctaUrl.trim()) payload.ctaUrl = ctaUrl.trim();
      await adsApi.create(payload);
      setTitle('');
      setBody('');
      setCtaLabel('');
      setCtaUrl('');
      setPriority(10);
      setActive(true);
      setPlacement('banner');
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function onToggleActive(ad: Ad) {
    setBusyId(ad.id);
    try {
      await adsApi.update(ad.id, { active: !ad.active });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function onDelete(ad: Ad) {
    if (!confirm(`Delete ad "${ad.title}"?`)) return;
    setBusyId(ad.id);
    try {
      await adsApi.remove(ad.id);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const columns: Column<Ad>[] = [
    {
      key: 'title',
      header: 'Ad',
      render: (a) => (
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-text">{a.title}</div>
          {a.body ? <div className="truncate text-xs text-muted">{a.body}</div> : null}
        </div>
      ),
    },
    {
      key: 'placement',
      header: 'Placement',
      render: (a) => <Badge tone="accent">{a.placement === 'banner' ? 'Banner' : 'Overlay'}</Badge>,
    },
    { key: 'priority', header: 'Priority', render: (a) => <span className="tabular-nums">{a.priority}</span> },
    {
      key: 'active',
      header: 'Status',
      render: (a) => (
        <Badge tone={a.active ? 'success' : 'neutral'}>{a.active ? 'Active' : 'Paused'}</Badge>
      ),
    },
    { key: 'created', header: 'Created', render: (a) => <span className="text-muted">{formatDateShort(a.createdAt)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (a) => (
        <div className="flex items-center justify-end gap-2">
          <Button size="sm" variant="secondary" loading={busyId === a.id} onClick={() => onToggleActive(a)}>
            {a.active ? 'Pause' : 'Resume'}
          </Button>
          <Button size="sm" variant="danger" loading={busyId === a.id} onClick={() => onDelete(a)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Ads" subtitle="Banner + startup ads shown to free users only." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          {error ? (
            <div className="mb-3 rounded-md border border-error-soft bg-error-soft px-4 py-2 text-sm text-red-800">
              {error}
            </div>
          ) : null}
          <Table rows={items} columns={columns} getKey={(a) => a.id} loading={loading} emptyTitle="No ads yet" />
        </div>

        <Card title="Create ad">
          <form onSubmit={onSubmit} className="space-y-3">
            <Field label="Title">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={120}
                className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </Field>
            <Field label="Body (optional)">
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={400}
                rows={3}
                className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="CTA label">
                <input
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  maxLength={40}
                  className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </Field>
              <Field label="CTA URL">
                <input
                  type="url"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Placement">
                <select
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value as typeof placement)}
                  className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                >
                  <option value="banner">Banner</option>
                  <option value="startup_overlay">Startup overlay</option>
                </select>
              </Field>
              <Field label="Priority">
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={priority}
                  onChange={(e) => setPriority(parseInt(e.target.value || '0', 10))}
                  className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-text">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-accent"
              />
              Active immediately
            </label>

            <Button type="submit" loading={saving} className="w-full">
              Create ad
            </Button>
            <div className="text-xs text-muted">
              Only free-plan users see ads. Never shown on scan or route screens.
            </div>
          </form>
        </Card>
      </div>
    </>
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
