import React from 'react';
import { EmptyState } from './EmptyState';

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  minWidthClass?: string;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  ariaLabel: string;
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  minWidthClass?: string;
}

export function DataTable<T>({
  ariaLabel,
  columns,
  rows,
  rowKey,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search query or filters.',
  minWidthClass = 'min-w-[800px]',
}: DataTableProps<T>) {
  if (rows.length === 0) {
    return (
      <div className="bg-white border border-light-outline-variant rounded-md shadow-sm">
        <EmptyState title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }

  return (
    <div className="bg-white border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
      <div
        tabIndex={0}
        role="region"
        aria-label={ariaLabel}
        className="overflow-x-auto focus:outline-none focus:ring-2 focus:ring-brand-blue"
      >
        <table className={`w-full ${minWidthClass} text-left border-collapse`}>
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
            <tr>
              {columns.map((col) => {
                const alignClass =
                  col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                      ? 'text-center'
                      : 'text-left';
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-4 py-3 text-xs font-semibold text-light-on-surface-variant whitespace-nowrap ${alignClass} ${col.minWidthClass ?? ''}`}
                  >
                    {col.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className="hover:bg-light-surface-container-low transition-colors duration-100"
              >
                {columns.map((col) => {
                  const alignClass =
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                        ? 'text-center'
                        : 'text-left';
                  return (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-sm text-light-on-surface ${alignClass}`}
                    >
                      {col.render(row)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
