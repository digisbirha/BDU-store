import { useEffect, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Clock3, Package, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';

const stageLabels = {
  pending_head_approval: 'Pending head approval',
  pending_property_admin_authorization: 'Pending property authorization',
  pending_clerk_verification: 'Pending clerk verification',
  applied: 'Applied to catalog',
  rejected: 'Rejected',
  stale: 'Stock changed; resubmit',
};

const stages = {
  head: { endpoint: 'head-approval', action: 'approved', label: 'Approve' },
  property_admin: { endpoint: 'authorization', action: 'authorized', label: 'Authorize' },
  clerk: { endpoint: 'verification', action: 'verified', label: 'Verify and save' },
};

export default function InventoryAdjustmentWorkflow({ embedded = false }) {
  const { user } = useAuth();
  const [adjustments, setAdjustments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [pagination, setPagination] = useState({ page: 1, limit: 8, total: 0, pages: 0 });
  const stage = stages[user?.role];
  const loadAdjustments = async (manual = false, requestedPage = page) => {
    if (manual) setRefreshing(true);
    try {
      const response = await api.get('/inventory/adjustments', { params: { page: requestedPage, limit: pageSize } });
      const nextPagination = response.data?.pagination || { page: requestedPage, limit: pageSize, total: 0, pages: 0 };
      setAdjustments(response.data?.data || []);
      setPagination(nextPagination);
      setPage(nextPagination.page || 1);
      setLastUpdated(new Date());
      if (manual) setNotice('Queue refreshed with the latest approval status.');
    } catch (loadError) {
      setError(loadError.response?.data?.message || 'Unable to load stock edit requests.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;
    const refresh = () => {
      api.get('/inventory/adjustments', { params: { page, limit: pageSize } }).then((response) => {
        if (active) {
          const nextPagination = response.data?.pagination || { page, limit: pageSize, total: 0, pages: 0 };
          setAdjustments(response.data?.data || []);
          setPagination(nextPagination);
          setPage(nextPagination.page || 1);
          setLastUpdated(new Date());
        }
      }).catch((loadError) => {
        if (active) setError(loadError.response?.data?.message || 'Unable to load stock edit requests.');
      }).finally(() => {
        if (active) setLoading(false);
      });
    };
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [page, pageSize]);

  const decide = async (adjustment, approved) => {
    if (!stage) return;
    setBusyId(adjustment._id);
    setError('');
    setNotice('');
    try {
      const response = await api.patch(`/inventory/adjustments/${adjustment._id}/${stage.endpoint}`, { approved });
      await loadAdjustments();
      setLastUpdated(new Date());
      setNotice(approved ? response.data?.message || `${stage.label} completed.` : 'Request rejected. Catalog stock was not changed.');
    } catch (actionError) {
      setError(actionError.response?.data?.message || 'The stock edit decision could not be saved.');
      await loadAdjustments();
    } finally {
      setBusyId('');
    }
  };

  const pendingCount = adjustments.filter((entry) => entry.status === 'pending_clerk_verification').length;
  const completedCount = adjustments.filter((entry) => entry.status === 'applied').length;
  const rejectedCount = adjustments.filter((entry) => ['rejected', 'stale'].includes(entry.status)).length;
  const totalDelta = adjustments.reduce((total, entry) => total + (Number(entry.requestedQuantity || 0) - Number(entry.baseQuantity || 0)), 0);
  const pageCount = Math.max(pagination.pages || 0, 1);
  const currentPage = Math.min(page, pageCount);
  const pageNumbers = [...new Set([1, currentPage - 1, currentPage, currentPage + 1, pageCount].filter((pageNumber) => pageNumber >= 1 && pageNumber <= pageCount))].sort((left, right) => left - right);
  const firstRecord = pagination.total ? (currentPage - 1) * pageSize + 1 : 0;
  const lastRecord = Math.min(currentPage * pageSize, pagination.total);
  const Container = embedded ? 'section' : 'main';
  return <Container className={`${embedded ? 'min-h-full' : 'min-h-screen'} bg-slate-50 text-slate-800`}>
    {!embedded && <header className="border-b border-slate-200 bg-white px-5 py-4 lg:px-8">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        <div><p className="text-[10px] font-bold uppercase text-blue-700">Inventory control</p><h1 className="mt-1 text-xl font-extrabold text-slate-900">Stock edit workflow</h1><p className="mt-1 text-xs text-slate-500">Head approval, property authorization, then clerk verification before catalog stock changes.</p></div>
        <Link to="/dashboard" className="inline-flex shrink-0 items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-50"><ArrowLeft className="h-4 w-4" />Dashboard</Link>
      </div>
    </header>}
    <div className={`mx-auto space-y-4 ${embedded ? 'max-w-none p-4 lg:p-6' : 'max-w-6xl p-5 lg:px-8'}`}>
      {embedded && <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Inventory control</p><h2 className="mt-1 text-2xl font-black tracking-tight text-slate-950">Stock edit approvals</h2><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">Review the final control step before an approved quantity is written to the live catalog.</p></div><div className="flex items-center gap-3"><span className="hidden text-[10px] font-semibold text-slate-400 sm:inline">{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Connecting...'}</span><button type="button" onClick={() => void loadAdjustments(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-[11px] font-bold text-blue-700 shadow-sm hover:bg-blue-50 disabled:opacity-50"><RefreshCw className={refreshing ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />Refresh queue</button></div></header>}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[['Awaiting verification', pendingCount, 'Clerk action required', Clock3, 'text-amber-700', 'bg-amber-50'], ['Queue records', pagination.total, 'Total in this stage', Package, 'text-blue-700', 'bg-blue-50'], ['Applied updates', completedCount, 'Catalog changes saved', CheckCircle2, 'text-emerald-700', 'bg-emerald-50'], ['Net quantity change', totalDelta > 0 ? `+${totalDelta}` : totalDelta, rejectedCount ? `${rejectedCount} rejected or stale` : 'No exceptions', ShieldCheck, totalDelta >= 0 ? 'text-cyan-700' : 'text-rose-700', totalDelta >= 0 ? 'bg-cyan-50' : 'bg-rose-50']].map(([label, value, detail, Icon, tone, background]) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-2 text-2xl font-black text-slate-950">{value}</p><p className="mt-1 text-[10px] text-slate-500">{detail}</p></div><span className={`rounded-lg p-2.5 ${background}`}><Icon className={`h-4 w-4 ${tone}`} /></span></div></div>)}
      </section>
      {notice && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><div className="flex items-center gap-2"><Package className="h-4 w-4 text-blue-700" /><h2 className="text-sm font-bold">{user?.role === 'storekeeper' ? 'My stock edit requests' : 'Requests awaiting your action'}</h2></div><span className="text-xs font-semibold text-slate-500">{pendingCount} awaiting action</span></div>
        {loading ? <p className="p-8 text-center text-xs text-slate-500">Loading live approval queue...</p> : adjustments.length === 0 ? <div className="p-12 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50"><CheckCircle2 className="h-7 w-7 text-emerald-600" /></div><p className="mt-4 text-base font-black text-slate-900">Queue is clear</p><p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-500">There are no stock edits waiting for Clerk verification. When Property Admin authorizes one, it will appear here automatically.</p><button type="button" onClick={() => void loadAdjustments(true)} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-800"><RefreshCw className="h-4 w-4" />Check for new requests</button></div> : <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs"><thead className="bg-slate-50 text-slate-600"><tr>{['Request', 'Catalog item', 'Current', 'Requested', 'Reason', 'Status', 'Actions'].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr></thead><tbody>{adjustments.map((entry) => <tr key={entry._id} className="border-t border-slate-100"><td className="px-4 py-3 font-semibold">{entry.adjustmentCode}<span className="mt-1 block text-[10px] font-normal text-slate-500">{entry.requestedBy?.name || 'Storekeeper'}</span></td><td className="px-4 py-3">{entry.item?.name || 'Catalog item'}<span className="mt-1 block text-[10px] text-slate-500">{entry.item?.code || '-'}</span></td><td className="px-4 py-3">{entry.baseQuantity} {entry.item?.unit || ''}</td><td className="px-4 py-3 font-bold text-slate-900">{entry.requestedQuantity} {entry.item?.unit || ''}</td><td className="max-w-56 whitespace-normal px-4 py-3">{entry.reason}</td><td className="px-4 py-3"><span className="inline-flex rounded bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800">{stageLabels[entry.status] || entry.status}</span><span className="mt-1 block text-[10px] text-slate-500">{entry.approvals?.length || 0}/3 checks</span></td><td className="px-4 py-3">{stage && entry.status !== 'applied' && entry.status !== 'rejected' && entry.status !== 'stale' ? <div className="flex gap-1"><button type="button" disabled={busyId === entry._id} onClick={() => decide(entry, true)} className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2 py-1.5 font-bold text-white disabled:opacity-50"><Check className="h-3.5 w-3.5" />{busyId === entry._id ? 'Saving...' : stage.label}</button><button type="button" disabled={busyId === entry._id} onClick={() => decide(entry, false)} className="rounded border border-red-200 p-1.5 text-red-700 disabled:opacity-50" aria-label={`Reject ${entry.adjustmentCode}`}><X className="h-4 w-4" /></button></div> : <span className="text-slate-400">-</span>}</td></tr>)}</tbody></table></div>}
      </section>
      {pagination.total > 0 && <nav className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs" aria-label="Stock approval pages"><span className="text-slate-500">Showing {firstRecord}-{lastRecord} of {pagination.total} requests</span><div className="flex flex-wrap items-center gap-2"><label className="flex items-center gap-2 font-semibold text-slate-600">Rows<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs"><option value={8}>8</option><option value={16}>16</option><option value={32}>32</option></select></label><button type="button" disabled={currentPage === 1 || loading} onClick={() => setPage(1)} aria-label="First stock approval page" className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:border-blue-300 disabled:cursor-not-allowed disabled:opacity-40"><ChevronsLeft className="h-4 w-4" /></button><button type="button" disabled={currentPage === 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} aria-label="Previous stock approval page" className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:border-blue-300 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>{pageNumbers.map((pageNumber, index) => <span key={pageNumber} className="inline-flex items-center gap-1">{index > 0 && pageNumber - pageNumbers[index - 1] > 1 && <span className="px-1 text-slate-400" aria-hidden="true">...</span>}<button type="button" disabled={loading} onClick={() => setPage(pageNumber)} aria-current={currentPage === pageNumber ? 'page' : undefined} className={`min-w-8 rounded-md px-2.5 py-1.5 font-bold ${currentPage === pageNumber ? 'bg-blue-700 text-white' : 'border border-slate-200 text-slate-700 hover:bg-slate-50'}`}>{pageNumber}</button></span>)}<button type="button" disabled={currentPage >= pageCount || loading} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} aria-label="Next stock approval page" className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:border-blue-300 disabled:cursor-not-allowed disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button><button type="button" disabled={currentPage >= pageCount || loading} onClick={() => setPage(pageCount)} aria-label="Last stock approval page" className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:border-blue-300 disabled:cursor-not-allowed disabled:opacity-40"><ChevronsRight className="h-4 w-4" /></button><span className="ml-1 min-w-20 text-center font-bold text-slate-700">Page {currentPage} of {pageCount}</span></div></nav>}
      {adjustments.some((entry) => entry.approvals?.length) && <section className="rounded-lg border border-slate-200 bg-white p-4"><h2 className="text-sm font-bold">Approval trail</h2><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{adjustments.filter((entry) => entry.approvals?.length).map((entry) => <div key={entry._id} className="border-l-2 border-blue-300 pl-3"><p className="text-xs font-semibold">{entry.adjustmentCode}</p><ol className="mt-2 space-y-1 text-[10px] text-slate-600">{entry.approvals.map((approval, index) => <li key={`${entry._id}-${index}`}>{approval.role.replace('_', ' ')}: {approval.action} by {approval.actor?.name || 'User'}</li>)}</ol></div>)}</div></section>}
    </div>
  </Container>;
}