import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './ui/Button';

const Pagination = ({ page = 1, totalPages = 1, total = 0, onPageChange, label = 'items' }) => {
  if (totalPages <= 1 && total <= 0) return null;

  const pages = [];
  const maxButtons = 5;
  let start = Math.max(1, page - Math.floor(maxButtons / 2));
  let end = Math.min(totalPages, start + maxButtons - 1);
  start = Math.max(1, end - maxButtons + 1);
  for (let i = start; i <= end; i += 1) pages.push(i);

  return (
    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-center text-sm text-slate-400 sm:text-left">
        Page {page} of {Math.max(totalPages, 1)}
        {typeof total === 'number' ? ` · ${total} ${label}` : ''}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
        <Button variant="secondary" size="sm" className="flex-1 sm:flex-none" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft className="h-4 w-4" /> Prev
        </Button>
        <span className="inline-flex h-9 min-w-[2.75rem] items-center justify-center rounded-xl border border-slate-700/80 px-2 text-sm font-medium text-white sm:hidden">
          {page}
        </span>
        <div className="hidden items-center gap-1.5 sm:flex">
          {pages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={p === page ? 'page' : undefined}
              className={`h-9 min-w-[2.25rem] rounded-xl px-2 text-sm font-medium transition ${
                p === page
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'border border-slate-700/80 text-white hover:border-cyan-500/40 hover:text-cyan-200'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="flex-1 sm:flex-none"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export default Pagination;
