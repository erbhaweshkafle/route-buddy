/**
 * UI formatting helpers. Intentionally small; keep them tested-by-usage
 * rather than over-engineered.
 */

export function initialsFromName(name?: string, email?: string): string {
  const source = (name ?? email ?? '').trim();
  if (!source) return '·';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function formatPlanLabel(plan: 'free' | 'premium'): string {
  return plan === 'premium' ? 'Premium' : 'Free';
}

export function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const s = Math.max(0, Math.floor((now - then) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export function formatCurrencyUSD(cents: number): string {
  const dollars = cents / 100;
  return `$${dollars.toFixed(dollars % 1 === 0 ? 0 : 2)}`;
}

export function formatQuota(used: number, limit: number | null): string {
  if (limit === null) return `${used} today`;
  return `${used} / ${limit} today`;
}
