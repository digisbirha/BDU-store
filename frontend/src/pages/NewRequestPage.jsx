import { useMemo } from 'react';

export default function SmartItemTable({ items }) {
  // Compute total requested items dynamically
  const totalItemsCount = useMemo(() => {
    return items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  }, [items]);

  // Check if any requested item exceeds current stock
  const hasStockWarning = useMemo(() => {
    return items.some((item) => item.quantity > item.stock);
  }, [items]);

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-sm font-bold text-slate-800">Requested Items Breakdown</h3>
        <span className="text-xs bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full font-bold">
          Total Requested: {totalItemsCount} units
        </span>
      </div>

      {hasStockWarning && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-xs font-semibold">
          ⚠️ Warning: One or more requested item quantities exceed available store stock. Approval may be delayed.
        </div>
      )}

      {/* Render Table */}
    </div>
  );
}