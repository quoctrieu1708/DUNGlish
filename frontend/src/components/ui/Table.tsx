import React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';

export interface Column<T> {
  key: string;
  header: string;
  render?: (item: T) => React.ReactNode;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  isLoading?: boolean;
  striped?: boolean;
  emptyMessage?: string;
  keyExtractor: (item: T) => string | number;
}

export function Table<T>({
  columns,
  data,
  isLoading,
  striped = true,
  emptyMessage,
  keyExtractor,
}: TableProps<T>) {
  const { t } = useTranslation();

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full text-left text-sm whitespace-nowrap">
        <thead className="uppercase tracking-wider border-b-2 border-slate-200 bg-slate-50 text-slate-500">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="px-6 py-4 font-medium">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={`skeleton-${i}`}>
                {columns.map((col) => (
                  <td key={`skeleton-col-${col.key}`} className="px-6 py-4">
                    <div className="h-4 bg-slate-200 rounded animate-pulse w-3/4"></div>
                  </td>
                ))}
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-6 py-8 text-center text-slate-500">
                {emptyMessage || t('common.noData')}
              </td>
            </tr>
          ) : (
            data.map((item, i) => (
              <tr 
                key={keyExtractor(item)} 
                className={cn(
                  "hover:bg-slate-50/80 transition-colors",
                  striped && i % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
                )}
              >
                {columns.map((col) => (
                  <td key={col.key} className="px-6 py-4 text-slate-700">
                    {col.render ? col.render(item) : (item as any)[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
