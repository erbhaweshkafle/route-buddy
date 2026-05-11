import type { ReactNode } from 'react';

/**
 * Minimal table. Pass a `columns` array that maps a row T to JSX.
 * No generic filtering / sorting — server-side pagination + search fields
 * on the page are the source of truth.
 */
export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  width?: string; // e.g. 'w-40'
  align?: 'left' | 'right' | 'center';
}

export interface TableProps<T> {
  rows: T[];
  columns: Column<T>[];
  getKey: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyBody?: string;
  onRowClick?: (row: T) => void;
}

export function Table<T>({
  rows,
  columns,
  getKey,
  loading,
  emptyTitle = 'No data',
  emptyBody,
  onRowClick,
}: TableProps<T>) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-white shadow-card">
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-canvas text-left text-xs font-semibold uppercase tracking-wide text-muted">
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={[
                    'px-4 py-3',
                    c.width ?? '',
                    c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : '',
                  ].join(' ')}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={`s-${i}`}>
                  {columns.map((c) => (
                    <td key={c.key} className="px-4 py-4">
                      <div className="h-3 w-3/4 animate-pulse rounded bg-canvas" />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center">
                  <div className="text-sm font-medium text-text">{emptyTitle}</div>
                  {emptyBody ? <div className="mt-1 text-xs text-muted">{emptyBody}</div> : null}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={getKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={[
                    'transition-colors',
                    onRowClick ? 'cursor-pointer hover:bg-canvas' : '',
                  ].join(' ')}
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={[
                        'px-4 py-3 align-middle',
                        c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : '',
                      ].join(' ')}
                    >
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
