import type { ReactNode } from 'react';

export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'error';

const TONES: Record<Tone, string> = {
  neutral: 'bg-canvas text-muted border border-border',
  accent:  'bg-accent-soft text-accent',
  success: 'bg-success-soft text-green-800',
  warning: 'bg-warning-soft text-amber-800',
  error:   'bg-error-soft text-red-800',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold',
        TONES[tone],
      ].join(' ')}
    >
      {children}
    </span>
  );
}
