import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  action?: ReactNode;
  padded?: boolean;
  children: ReactNode;
}

export function Card({ title, action, padded = true, className = '', children, ...rest }: CardProps) {
  return (
    <div
      {...rest}
      className={[
        'rounded-xl border border-border bg-white shadow-card',
        className,
      ].join(' ')}
    >
      {title || action ? (
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          {title ? <h3 className="text-sm font-semibold text-text">{title}</h3> : <span />}
          {action}
        </div>
      ) : null}
      <div className={padded ? 'p-5' : ''}>{children}</div>
    </div>
  );
}
