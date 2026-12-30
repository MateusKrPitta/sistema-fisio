'use client';

import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CustomSelect, type SelectOption } from '@/components/custom-select';

interface PaginationBarProps {
  total: number;
  perPage: number;
  currentPage: number;
  lastPage: number;
  singularLabel?: string;
  pluralLabel?: string;
  onPageChange: (nextPage: number) => void;
  onPerPageChange?: (nextPerPage: number) => void;
  perPageOptions?: SelectOption[];
}

const DEFAULT_PER_PAGE_OPTIONS: SelectOption[] = [
  { value: '10', label: '10 por página' },
  { value: '20', label: '20 por página' },
  { value: '50', label: '50 por página' },
];

function computePaginationPages(current: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  if (current > 3) pages.push('ellipsis');
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  for (let i = start; i <= end; i++) pages.push(i);
  if (current < totalPages - 2) pages.push('ellipsis');
  pages.push(totalPages);
  return pages;
}

export const PaginationBar = React.memo(function PaginationBar({
  total,
  perPage,
  currentPage,
  lastPage,
  singularLabel = 'registro',
  pluralLabel = 'registros',
  onPageChange,
  onPerPageChange,
  perPageOptions = DEFAULT_PER_PAGE_OPTIONS,
}: PaginationBarProps) {
  const pageNumbers = useMemo(
    () => computePaginationPages(currentPage, lastPage),
    [currentPage, lastPage]
  );

  if (total <= 0) return null;

  const startItem = (currentPage - 1) * perPage + 1;
  const endItem = Math.min(currentPage * perPage, total);

  return (
    <div className="px-3.5 sm:px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 rounded-b-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
      <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2.5 sm:gap-3">
        <span className="tabular-nums">
          Mostrando{' '}
          <strong className="font-mono text-slate-900 dark:text-slate-100">
            {startItem}–{endItem}
          </strong>{' '}
          de{' '}
          <strong className="font-mono text-slate-900 dark:text-slate-100">{total}</strong>{' '}
          {total === 1 ? singularLabel : pluralLabel}
        </span>

        {onPerPageChange && (
          <div className="w-36">
            <CustomSelect
              size="sm"
              placement="top"
              value={String(perPage)}
              onChange={(val) => onPerPageChange(Number(val) || 10)}
              options={perPageOptions}
            />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          aria-label="Página anterior"
          className="inline-flex items-center justify-center gap-1 h-9 sm:h-8 px-3 sm:px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium transition-all cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          <span>Anterior</span>
        </button>

        {/* Mobile compact page indicator */}
        <span className="sm:hidden text-xs font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200 px-2">
          {currentPage} / {lastPage}
        </span>

        {/* Desktop/Tablet numbered pages */}
        <div className="hidden sm:flex items-center gap-1">
          {pageNumbers.map((item, idx) =>
            item === 'ellipsis' ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-1.5 text-slate-400 dark:text-slate-500 select-none"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={item === currentPage ? 'page' : undefined}
                className={`min-w-8 h-8 px-2 rounded-lg text-xs font-mono font-semibold tabular-nums transition-colors cursor-pointer ${
                  item === currentPage
                    ? 'bg-blue-600 text-white shadow-2xs border border-blue-600'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {item}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(Math.min(lastPage, currentPage + 1))}
          disabled={currentPage >= lastPage}
          aria-label="Próxima página"
          className="inline-flex items-center justify-center gap-1 h-9 sm:h-8 px-3 sm:px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium transition-all cursor-pointer"
        >
          <span>Próxima</span>
          <ChevronRight className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
        </button>
      </div>
    </div>
  );
});
