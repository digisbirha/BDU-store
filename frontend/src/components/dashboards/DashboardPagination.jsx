import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function DashboardPagination({ page, pageCount, total, pageSize, onPageChange }) {
  const first = total ? (page - 1) * pageSize + 1 : 0;
  const last = Math.min(page * pageSize, total);

  if (pageCount <= 1) return null;

  return <nav className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500" aria-label="Pagination">
    <span>Showing {first}-{last} of {total}</span>
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page" className="rounded border border-slate-200 p-1.5 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
      <span>Page {page} of {pageCount}</span>
      <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= pageCount} aria-label="Next page" className="rounded border border-slate-200 p-1.5 disabled:cursor-not-allowed disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
    </div>
  </nav>;
}