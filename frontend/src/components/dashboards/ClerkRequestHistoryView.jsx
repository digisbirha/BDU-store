import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, Download, Eye, History, RefreshCw, RotateCcw, Search, XCircle } from 'lucide-react';
import { getClerkHistory, getRequest } from '../../services/requestService';

const responseData = (response) => response?.data?.data ?? response?.data ?? [];
const errorMessage = (error) => error?.response?.data?.message || error?.response?.data?.error || 'Request history could not be loaded.';
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : '-';
const statusLabel = (value) => value?.replaceAll('_', ' ') || '-';
const percent = (value, total) => total ? `${((value / total) * 100).toFixed(2)}%` : '0.00%';

function Stat({ title, value, subtitle, tone, Icon }) {
  return <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between"><div><p className={`text-[10px] font-bold ${tone}`}>{title}</p><p className="mt-2 text-2xl font-extrabold text-slate-900">{value}</p><p className="mt-1 text-[10px] text-slate-500">{subtitle}</p></div><span className={`flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50 ${tone}`}><Icon className="h-5 w-5" /></span></div></div>;
}

function Status({ value }) {
  const tone = ['head_rejected', 'cancelled'].includes(value) ? 'bg-red-50 text-red-600' : value === 'returned_for_correction' ? 'bg-blue-50 text-blue-700' : ['submitted', 'pending_clerk_verification', 'pending_authorization'].includes(value) ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700';
  return <span className={`rounded px-2 py-1 text-[9px] font-bold capitalize ${tone}`}>{statusLabel(value)}</span>;
}

export default function ClerkRequestHistoryView() {
  const [requests, setRequests] = useState([]);
  const [statistics, setStatistics] = useState({ total: 0, thisMonth: 0, approved: 0, pending: 0, rejected: 0, returned: 0 });
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ search: '', status: '', department: '', from: '', to: '' });
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadHistory = async (page = 1) => {
    setBusy(true); setError('');
    try {
      const response = await getClerkHistory({ ...filters, page, limit: pagination.limit });
      setRequests(responseData(response));
      setStatistics(response.data?.statistics || { total: 0, thisMonth: 0, approved: 0, pending: 0, rejected: 0, returned: 0 });
      setDepartments(response.data?.departments || []);
      setPagination(response.data?.pagination || { page, limit: pagination.limit, total: 0, pages: 0 });
    } catch (historyError) { setError(errorMessage(historyError)); } finally { setBusy(false); }
  };

  useEffect(() => { loadHistory(1); }, [filters.search, filters.status, filters.department, filters.from, filters.to]);

  const updateFilter = (field, value) => setFilters((current) => ({ ...current, [field]: value }));
  const clearFilters = () => setFilters({ search: '', status: '', department: '', from: '', to: '' });
  const viewRequest = async (request) => {
    setSelected(request); setError('');
    try { setSelected(responseData(await getRequest(request._id))); } catch (requestError) { setError(errorMessage(requestError)); }
  };
  const downloadCsv = () => {
    if (!requests.length) return setError('There are no request records to download.');
    const header = ['Request', 'Requester', 'Department', 'Purpose', 'Date', 'Items', 'Status'];
    const rows = requests.map((request) => [request.requestCode || request.requestId, request.requester?.name || '', request.department || '', request.purpose || '', formatDate(request.requestDate), request.items?.length || 0, request.status || '']);
    const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const link = window.document.createElement('a'); link.href = url; link.download = 'clerk-request-history.csv'; link.click(); URL.revokeObjectURL(url);
  };

  return <div className="mx-auto max-w-[1180px] space-y-4 p-4 lg:p-6">
    <div><p className="text-[10px] font-bold text-blue-700">Dashboard <span className="px-1 text-slate-400">/</span> Request History</p><h2 className="mt-1 text-2xl font-extrabold text-[#102b50]">Request History</h2><p className="mt-1 text-[11px] text-slate-500">View real material requests and their current workflow status.</p></div>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6"><Stat title="Total Requests" value={statistics.total} subtitle="Matching records" tone="text-purple-600" Icon={ClipboardList} /><Stat title="This Month" value={statistics.thisMonth} subtitle="Current month" tone="text-emerald-600" Icon={CalendarDays} /><Stat title="Approved" value={statistics.approved} subtitle={percent(statistics.approved, statistics.total)} tone="text-emerald-600" Icon={CheckCircle2} /><Stat title="Pending" value={statistics.pending} subtitle={percent(statistics.pending, statistics.total)} tone="text-amber-600" Icon={History} /><Stat title="Rejected" value={statistics.rejected} subtitle={percent(statistics.rejected, statistics.total)} tone="text-red-600" Icon={XCircle} /><Stat title="Returned" value={statistics.returned} subtitle={percent(statistics.returned, statistics.total)} tone="text-blue-600" Icon={RotateCcw} /></section>
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-wrap items-end gap-3"><label className="min-w-[220px] flex-1 text-[10px] font-bold">Search<div className="relative mt-1.5"><Search className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-slate-400" /><input value={filters.search} onChange={(event) => updateFilter('search', event.target.value)} placeholder="Request ID, item, requester, purpose..." className="h-9 w-full rounded-md border border-slate-200 pl-7 pr-2 text-[10px]" /></div></label><label className="text-[10px] font-bold">Status<select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)} className="mt-1.5 h-9 w-44 rounded-md border border-slate-200 bg-white px-2 text-[10px]"><option value="">All Statuses</option><option value="submitted">Submitted</option><option value="pending_clerk_verification">Pending clerk verification</option><option value="approved_head">Approved by head</option><option value="authorized">Authorized</option><option value="issued">Issued</option><option value="completed">Completed</option><option value="head_rejected">Rejected</option><option value="returned_for_correction">Returned for correction</option><option value="cancelled">Cancelled</option></select></label><label className="text-[10px] font-bold">Department<select value={filters.department} onChange={(event) => updateFilter('department', event.target.value)} className="mt-1.5 h-9 w-40 rounded-md border border-slate-200 bg-white px-2 text-[10px]"><option value="">All Departments</option>{departments.map((department) => <option key={department} value={department}>{department}</option>)}</select></label><label className="text-[10px] font-bold">From<input type="date" value={filters.from} onChange={(event) => updateFilter('from', event.target.value)} className="mt-1.5 h-9 w-36 rounded-md border border-slate-200 px-2 text-[10px]" /></label><label className="text-[10px] font-bold">To<input type="date" value={filters.to} onChange={(event) => updateFilter('to', event.target.value)} className="mt-1.5 h-9 w-36 rounded-md border border-slate-200 px-2 text-[10px]" /></label></div><div className="mt-3 flex justify-end gap-2"><button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 rounded border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600"><RefreshCw className="h-3.5 w-3.5" />Clear</button><button type="button" onClick={downloadCsv} className="inline-flex items-center gap-1 rounded border border-blue-200 px-3 py-2 text-[10px] font-bold text-blue-700"><Download className="h-3.5 w-3.5" />Download current page</button></div></section>
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><h3 className="text-sm font-extrabold">Request records</h3><span className="text-[10px] text-slate-500">{busy ? 'Loading...' : `${pagination.total} matching records`}</span></div><div className="overflow-x-auto"><table className="w-full min-w-[960px] text-left text-[10px]"><thead className="bg-slate-50"><tr>{['Request', 'Requester', 'Department', 'Purpose', 'Request date', 'Items', 'Status', 'Last update', 'View'].map((heading) => <th key={heading} className="px-3 py-3 font-bold text-slate-600">{heading}</th>)}</tr></thead><tbody>{requests.map((request) => <tr key={request._id} className={`border-t border-slate-100 ${selected?._id === request._id ? 'bg-blue-50' : ''}`}><td className="px-3 py-3 font-semibold text-blue-700">{request.requestCode || request.requestId}</td><td className="px-3 py-3">{request.requester?.name || '-'}</td><td className="px-3 py-3">{request.department || '-'}</td><td className="max-w-[220px] truncate px-3 py-3">{request.purpose || request.requestTitle || '-'}</td><td className="px-3 py-3 whitespace-nowrap">{formatDate(request.requestDate)}</td><td className="px-3 py-3">{request.items?.length || 0}</td><td className="px-3 py-3"><Status value={request.status} /></td><td className="px-3 py-3 whitespace-nowrap">{formatDate(request.updatedAt)}</td><td className="px-3 py-3"><button type="button" onClick={() => viewRequest(request)} aria-label={`View ${request.requestCode || 'request'}`} className="text-blue-700"><Eye className="h-4 w-4" /></button></td></tr>)}{!requests.length && <tr><td colSpan="9" className="px-4 py-10 text-center text-[10px] text-slate-500">No requests match the current filters.</td></tr>}</tbody></table></div><div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>Page {pagination.page} of {pagination.pages || 1}</span><div className="flex gap-2"><button type="button" onClick={() => loadHistory(pagination.page - 1)} disabled={busy || pagination.page <= 1} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 disabled:opacity-40"><ChevronLeft className="h-3 w-3" />Previous</button><button type="button" onClick={() => loadHistory(pagination.page + 1)} disabled={busy || pagination.page >= pagination.pages} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 disabled:opacity-40">Next<ChevronRight className="h-3 w-3" /></button></div></div></section>
    {selected && <section className="rounded-lg border border-blue-100 bg-blue-50 p-4"><div className="flex items-center justify-between"><h3 className="text-sm font-extrabold text-[#102b50]">Request details</h3><button type="button" onClick={() => setSelected(null)} className="text-[10px] font-bold text-slate-600">Close</button></div><div className="mt-3 grid gap-3 text-[10px] sm:grid-cols-2 lg:grid-cols-4"><p><b>Request:</b> {selected.requestCode || selected.requestId}</p><p><b>Requester:</b> {selected.requester?.name || '-'}</p><p><b>Department:</b> {selected.department || '-'}</p><p><b>Status:</b> <Status value={selected.status} /></p><p><b>Purpose:</b> {selected.purpose || '-'}</p><p><b>Requested:</b> {formatDate(selected.requestDate)}</p><p><b>Items:</b> {selected.items?.length || 0}</p><p><b>Updated:</b> {formatDate(selected.updatedAt)}</p></div></section>}
    {error && <p className="rounded-md bg-red-50 px-3 py-2 text-[10px] font-semibold text-red-700" role="alert">{error}</p>}
  </div>;
}