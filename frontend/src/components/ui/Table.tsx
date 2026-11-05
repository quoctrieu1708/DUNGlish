import React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';
import { Skeleton } from './Skeleton';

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
    <div className="w-full overflow-x-auto rounded-[24px] border-[1.5px] border-[rgba(255,255,255,0.85)] shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)]">
      <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
        <thead className="uppercase tracking-wider border-b border-[#D8C6FF]/70 bg-[rgba(139,92,246,0.10)] text-[#5F34C7] font-semibold text-[11px] sm:text-xs">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="px-4 py-3.5 sm:px-6 sm:py-4">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#D8C6FF]/40">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={`skeleton-${i}`}>
                {columns.map((col) => (
                  <td key={`skeleton-col-${col.key}`} className="px-4 py-3.5 sm:px-6 sm:py-4">
                    <Skeleton className="h-4 w-3/4" />
                  </td>
                ))}
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-[#6A5E8E]">
                {emptyMessage || t('common.noData')}
              </td>
            </tr>
          ) : (
            data.map((item, i) => (
              <tr
                key={keyExtractor(item)}
                className={cn(
                  'hover:bg-[rgba(139,92,246,0.08)] transition-colors',
                  striped && i % 2 !== 0 ? 'bg-[rgba(139,92,246,0.04)]' : 'bg-transparent'
                )}
              >
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-3.5 sm:px-6 sm:py-4 text-[#2B1F4B]">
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
