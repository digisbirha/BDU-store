import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, ClipboardCheck, FileText, RefreshCw, RotateCcw, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';

const conditions = [
  ['good', 'Good / usable'], ['damaged', 'Damaged'], ['partially_damaged', 'Partially damaged'],
  ['defective', 'Defective'], ['needs_repair', 'Needs repair'], ['missing_parts', 'Missing parts'],
  ['expired', 'Expired'], ['obsolete', 'Obsolete'],
];
const statusLabels = {
  pending_storekeeper_verification: 'Awaiting store inspection',
  pending_clerk_verification: 'Awaiting clerk verification',
  processing: 'Recording',
  completed: 'Recorded',
  rejected: 'Rejected',
};
const workflowSteps = [
  ['Requester submits', 'Select issued item, quantity, condition, and reason'],
  ['Storekeeper inspects', 'Confirm the received condition and route it onward'],
  ['Clerk verifies', 'Approve the disposition before inventory changes'],
  ['Inventory is updated', 'Stock is available, damaged, under repair, or quarantined'],
];
export default function MaterialReturnsPage({ embedded = false }) {
  const { user } = useAuth();
  const [returns, setReturns] = useState([]);
  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState('');
  const [selectedLine, setSelectedLine] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [condition, setCondition] = useState('good');
  const [reason, setReason] = useState('');
  const [inspectionConditions, setInspectionConditions] = useState({});
  const [decisionComments, setDecisionComments] = useState({});
  const [selectedReturnId, setSelectedReturnId] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [summary, setSummary] = useState({ total: 0, awaitingStore: 0, awaitingClerk: 0, completed: 0, rejected: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const isRequester = user?.role === 'requester';
  const currentStep = isRequester ? 0 : user?.role === 'storekeeper' ? 1 : user?.role === 'clerk' ? 2 : 3;

  const refreshIssuedRequests = useCallback(async () => {
    if (!isRequester) return;
    setRequestsLoading(true);
    setRequestsError('');
    try {
      const { data } = await api.get('/requests/my-requests');
      setRequests(data?.data || []);
    } catch (requestError) {
      setRequestsError(requestError.response?.data?.message || 'Unable to check your issued items.');
    } finally {
      setRequestsLoading(false);
    }
  }, [isRequester]);

  const refreshReturns = useCallback(async (requestedPage = 1) => {
    setRefreshing(true);
    setError('');
    try {
      const { data } = await api.get('/returns', { params: {
        page: requestedPage,
        limit: pagination.limit,
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: search.trim() || undefined,
      } });
      setReturns(data?.data || []);
      setSummary(data?.summary || { total: 0, awaitingStore: 0, awaitingClerk: 0, completed: 0, rejected: 0 });
      setPagination(data?.pagination || { page: requestedPage, limit: 10, total: 0, pages: 0 });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load material returns.');
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, [pagination.limit, search, statusFilter]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => { if (active) void refreshReturns(1); }, search ? 250 : 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [refreshReturns, search]);

  useEffect(() => {
    if (!isRequester) return undefined;
    const timer = window.setTimeout(() => void refreshIssuedRequests(), 0);
    return () => window.clearTimeout(timer);
  }, [isRequester, refreshIssuedRequests]);

  const returnableLines = requests.flatMap((request) => (request.items || []).map((line) => ({ request, line })))
    .filter(({ request, line }) => ['issued', 'transaction_recorded', 'completed'].includes(request.status)
      && line.item?.materialType === 'consumable'
      && Number(line.issuedQuantity || 0) > Number(line.returnedQuantity || 0) + Number(line.returnReservedQuantity || 0));
  const selected = returnableLines.find(({ request, line }) => selectedLine === `${request._id}:${line._id}`);
  const selectedReturn = returns.find((record) => record._id === selectedReturnId);
  const remaining = selected ? selected.line.issuedQuantity - (selected.line.returnedQuantity || 0) - (selected.line.returnReservedQuantity || 0) : 0;
  const pageCount = Math.max(pagination.pages, 1);
  const firstRecord = pagination.total ? (pagination.page - 1) * pagination.limit + 1 : 0;
  const lastRecord = Math.min(pagination.page * pagination.limit, pagination.total);
  const statusOptions = user?.role === 'clerk'
    ? Object.entries(statusLabels).filter(([value]) => ['pending_clerk_verification', 'processing'].includes(value))
    : Object.entries(statusLabels);

  const submitReturn = async (event) => {
    event.preventDefault();
    if (!selected) return setError('Select an issued consumable material.');
    setBusyId('submit');
    setError('');
    setMessage('');
    try {
      const { data } = await api.post('/returns', {
        requestId: selected.request._id,
        requestItemId: selected.line._id,
        quantity: Number(quantity),
        condition,
        reason,
      });
      setMessage(`${data.data.returnNumber} submitted for store inspection.`);
      setSelectedLine('');
      setQuantity('1');
      setReason('');
      await refreshIssuedRequests();
      await refreshReturns(1);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to submit this return.');
    } finally { setBusyId(''); }
  };

  const decide = async (record, action, approved = true) => {
    const comments = decisionComments[record._id]?.trim() || '';
    if (!approved && !comments) {
      setSelectedReturnId(record._id);
      setReviewOpen(true);
      setError('Add a reason before rejecting this return.');
      return;
    }
    setBusyId(record._id);
    setError('');
    setMessage('');
    try {
      const endpoint = action === 'receive' ? 'receive' : 'verify';
      const body = action === 'receive' ? { approved, condition: inspectionConditions[record._id] || record.reportedCondition, comments } : { approved, comments };
      const { data } = await api.patch(`/returns/${record._id}/${endpoint}`, body);
      setReturns((current) => current.map((entry) => entry._id === record._id ? data.data : entry));
      setMessage(data.message || `${record.returnNumber} updated.`);
      setSelectedReturnId('');
      setReviewOpen(false);
      await refreshReturns(pagination.page);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The return action could not be saved.');
      await refreshReturns().catch(() => {});
    } finally { setBusyId(''); }
  };

  const Container = embedded ? 'section' : 'main';
  return <Container className={`${embedded ? 'min-h-full' : 'min-h-screen'} bg-slate-50 text-slate-800`}>
    {!embedded && <header className="border-b border-slate-200 bg-white px-5 py-4 lg:px-8"><div className="mx-auto flex max-w-6xl items-center justify-between gap-4"><div><p className="text-[10px] font-bold uppercase text-emerald-700">Material lifecycle</p><h1 className="mt-1 text-xl font-extrabold text-slate-900">Material returns</h1><p className="mt-1 text-xs text-slate-500">Returns are inspected before inventory is changed.</p></div><Link to="/dashboard" className="inline-flex shrink-0 items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-50"><ArrowLeft className="h-4 w-4" />Dashboard</Link></div></header>}
    <div className={`mx-auto ${embedded ? 'max-w-none space-y-3 p-3 lg:p-4' : 'max-w-6xl space-y-4 p-5 lg:px-8'}`}>
      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"><span>{error}</span><button type="button" onClick={() => void refreshReturns(pagination.page)} disabled={refreshing} className="rounded border border-red-200 bg-white px-3 py-1.5 font-bold hover:bg-red-100 disabled:opacity-50">{refreshing ? 'Retrying...' : 'Retry'}</button></div>}
      {message && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{message}</p>}
      <section className={`rounded-lg border border-slate-200 bg-white ${embedded ? 'p-3' : 'p-4'}`} aria-label="Material return workflow">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-emerald-700">Return workflow</p><h2 className="mt-1 text-sm font-extrabold text-slate-900">From return request to verified stock</h2><p className="mt-1 text-[10px] text-slate-500">Inventory changes only after Clerk verification.</p></div><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-800">Your step: {workflowSteps[currentStep][0]}</span><Link to="/asset-returns" className="rounded-md border border-blue-200 bg-white px-3 py-1.5 text-[10px] font-bold text-blue-800 hover:bg-blue-50">Fixed asset returns</Link></div></div>
        <ol className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{workflowSteps.map(([title, description], index) => { const Icon = index < currentStep ? CheckCircle2 : index === 0 ? RotateCcw : index === 1 ? ClipboardCheck : index === 2 ? Check : FileText; return <li key={title} className={`flex min-w-0 items-start gap-2 rounded-md border p-3 ${index === currentStep ? 'border-emerald-300 bg-emerald-50' : 'border-slate-100 bg-slate-50'}`}><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${index === currentStep ? 'bg-emerald-700 text-white' : 'bg-white text-slate-500'}`}><Icon className="h-4 w-4" /></span><span className="min-w-0"><span className={`block text-[10px] font-bold ${index === currentStep ? 'text-emerald-900' : 'text-slate-700'}`}>{title}</span><span className={`mt-1 text-[9px] leading-4 text-slate-500 ${embedded ? 'hidden' : 'block'}`}>{description}</span></span></li>; })}</ol>
      </section>
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5" aria-label="Material return summary">
        {[[isRequester ? 'My returns' : 'Queue records', summary.total, 'border-l-emerald-500'], ['Awaiting store', summary.awaitingStore, 'border-l-amber-500'], ['Awaiting clerk', summary.awaitingClerk, 'border-l-blue-500'], ['Completed', summary.completed, 'border-l-green-600'], ['Rejected', summary.rejected, 'border-l-rose-500']].map(([label, value, tone]) => <article key={label} className={`flex items-center justify-between gap-2 rounded-lg border border-l-4 border-slate-200 bg-white ${tone} ${embedded ? 'px-3 py-2' : 'px-4 py-3'}`}><p className="text-[9px] font-bold uppercase text-slate-500 sm:text-[10px]">{label}</p><p className="text-lg font-extrabold text-slate-900">{value}</p></article>)}
      </section>
      <div className={`flex flex-wrap items-end gap-2 rounded-lg border border-slate-200 bg-white ${embedded ? 'p-2' : 'p-3'}`}>
        <label className="min-w-[200px] flex-1 text-[10px] font-bold text-slate-600">Search returns<span className="relative mt-1 block"><Search className="absolute left-3 top-2 h-4 w-4 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Return, request, requester, material, department" className={`${embedded ? 'h-8' : 'h-9'} w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs font-normal outline-none focus:border-emerald-600`} /></span></label>
        <label className="min-w-[150px] text-[10px] font-bold text-slate-600">Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={`${embedded ? 'h-8' : 'h-9'} mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal`}><option value="all">All statuses</option>{statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <button type="button" onClick={() => void refreshReturns(pagination.page)} disabled={refreshing} className={`inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 ${embedded ? 'h-8' : 'h-9'}`}><RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />Refresh</button>
        {(search || statusFilter !== 'all') && <button type="button" onClick={() => { setSearch(''); setStatusFilter('all'); }} className="h-8 rounded-md px-3 text-xs font-semibold text-slate-500 hover:bg-slate-100">Clear</button>}
      </div>
      {isRequester && <section className={`mx-auto w-full rounded-lg border border-slate-200 bg-white ${embedded ? 'max-w-4xl p-3' : 'p-4'}`}><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><RotateCcw className="h-4 w-4 text-emerald-700" /><h2 className="text-sm font-bold">Start a return</h2></div><button type="button" onClick={() => void refreshIssuedRequests()} disabled={requestsLoading} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-[10px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${requestsLoading ? 'animate-spin' : ''}`} />Refresh issued items</button></div><form onSubmit={submitReturn} className={`material-return-form ${embedded ? 'mt-3 gap-2' : 'mt-4 gap-3'} grid md:grid-cols-2`}>
        <label className="text-xs font-semibold text-slate-700 md:col-span-2">Original issued material<select required value={selectedLine} onChange={(event) => setSelectedLine(event.target.value)} disabled={requestsLoading || !!requestsError || returnableLines.length === 0} className={`mt-1 block w-full rounded border border-slate-200 bg-white px-3 font-normal disabled:cursor-not-allowed disabled:bg-slate-50 ${embedded ? 'h-9' : 'h-10'}`}><option value="">{requestsLoading ? 'Checking issued items...' : requestsError ? 'Issued items could not be loaded' : returnableLines.length ? 'Select request and material' : 'No eligible issued material'}</option>{returnableLines.map(({ request, line }) => <option key={line._id} value={`${request._id}:${line._id}`}>{request.requestCode} · {line.item?.name} · Remaining {line.issuedQuantity - (line.returnedQuantity || 0) - (line.returnReservedQuantity || 0)}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-700">Quantity<input required type="number" min="1" max={remaining} value={quantity} onChange={(event) => setQuantity(event.target.value)} disabled={!selected || busyId === 'submit'} className={`mt-1 block w-full rounded border border-slate-200 px-3 font-normal disabled:bg-slate-50 ${embedded ? 'h-9' : 'h-10'}`} /></label>
        <label className="text-xs font-semibold text-slate-700">Condition<select value={condition} onChange={(event) => setCondition(event.target.value)} disabled={!selected || busyId === 'submit'} className={`mt-1 block w-full rounded border border-slate-200 bg-white px-3 font-normal disabled:bg-slate-50 ${embedded ? 'h-9' : 'h-10'}`}>{conditions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-700 md:col-span-2">Reason<textarea required maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} disabled={!selected || busyId === 'submit'} rows={embedded ? '2' : '3'} className={`mt-1 block w-full rounded border border-slate-200 font-normal disabled:bg-slate-50 ${embedded ? 'p-2' : 'p-3'}`} placeholder="Explain why this material is being returned" /></label>
        <div className="material-workflow-actions flex flex-wrap items-center justify-between gap-2 md:col-span-2"><p className="text-[10px] text-slate-500">The storekeeper inspects the return; a clerk verifies before stock is updated.</p><button type="submit" disabled={busyId === 'submit' || !selected} className="inline-flex items-center gap-2 rounded bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{busyId === 'submit' ? 'Submitting...' : 'Submit return'}</button></div>
      </form>{requestsLoading ? <p role="status" className="mt-3 rounded bg-blue-50 p-3 text-xs text-blue-800">Checking your issued materials...</p> : requestsError ? <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><span>{requestsError}</span><button type="button" onClick={() => void refreshIssuedRequests()} className="rounded border border-rose-200 bg-white px-3 py-1.5 font-bold hover:bg-rose-100">Retry</button></div> : returnableLines.length === 0 && <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 bg-slate-50 p-3"><div><p className="text-xs font-bold text-slate-800">No eligible consumables to return</p><p className="mt-1 text-[10px] leading-4 text-slate-600">This form is for issued consumable materials with quantity remaining. Fixed assets must be returned through a separate inspection and verification workflow.</p></div><div className="flex shrink-0 flex-wrap gap-2"><Link to="/requests/my-requests" className="rounded-md border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-700 hover:bg-slate-100">View my requests</Link><Link to="/asset-returns" className="rounded-md bg-blue-700 px-3 py-2 text-[10px] font-bold text-white hover:bg-blue-800">Return a fixed asset</Link></div></div>}</section>}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><div className="flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-blue-700" /><h2 className="text-sm font-bold">{isRequester ? 'My return history' : user?.role === 'storekeeper' ? 'Returns awaiting store inspection' : 'Returns awaiting clerk verification'}</h2></div><span className="text-xs text-slate-500">{returns.length} records</span></div>
        {loading ? <p className="p-8 text-center text-xs text-slate-500">Loading returns...</p> : returns.length === 0 ? <div className="p-10 text-center"><RotateCcw className="mx-auto h-7 w-7 text-slate-300" /><p className="mt-2 text-sm font-semibold text-slate-700">No material returns</p><p className="mt-1 text-xs text-slate-500">Submitted and assigned return records will appear here.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[860px] text-left text-xs"><thead className="bg-slate-50 text-slate-600"><tr>{['Return', 'Issue request', 'Requester', 'Material', 'Qty', 'Condition', 'Status', 'Action'].map((label) => <th key={label} className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead><tbody>{returns.map((record) => <tr key={record._id} className="border-t border-slate-100"><td className="px-4 py-3 font-semibold">{record.returnNumber}<span className="mt-1 block text-[10px] font-normal text-slate-500">{new Date(record.createdAt).toLocaleDateString()}</span></td><td className="px-4 py-3">{record.request?.requestCode || '-'}</td><td className="px-4 py-3">{record.requester?.name || 'Requester'}<span className="mt-1 block text-[10px] text-slate-500">{record.department}</span></td><td className="px-4 py-3">{record.item?.name || 'Material'}<span className="mt-1 block text-[10px] text-slate-500">{record.item?.code || '-'}</span></td><td className="px-4 py-3 font-bold">{record.quantity} {record.item?.unit || ''}<span className="mt-1 block text-[10px] font-normal text-slate-500">of {record.issuedQuantity} issued</span></td><td className="px-4 py-3">{conditions.find(([value]) => value === (record.verifiedCondition || record.reportedCondition))?.[1] || record.reportedCondition}</td><td className="px-4 py-3"><span className="rounded bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800">{statusLabels[record.status] || record.status}</span></td><td className="px-4 py-3">{user?.role === 'storekeeper' && record.status === 'pending_storekeeper_verification' ? <div className="flex items-center gap-1"><select aria-label={`Inspected condition for ${record.returnNumber}`} value={inspectionConditions[record._id] || record.reportedCondition} onChange={(event) => setInspectionConditions((current) => ({ ...current, [record._id]: event.target.value }))} className="max-w-36 rounded border border-slate-200 bg-white px-2 py-1">{conditions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><button type="button" disabled={busyId === record._id} onClick={() => decide(record, 'receive')} className="rounded bg-emerald-700 p-1.5 text-white disabled:opacity-50" aria-label={`Inspect ${record.returnNumber}`}><Check className="h-4 w-4" /></button><button type="button" disabled={busyId === record._id} onClick={() => decide(record, 'receive', false)} className="rounded border border-red-200 p-1.5 text-red-700 disabled:opacity-50" aria-label={`Reject ${record.returnNumber}`}><X className="h-4 w-4" /></button></div> : user?.role === 'clerk' && record.status === 'pending_clerk_verification' ? <div className="flex gap-1"><button type="button" disabled={busyId === record._id} onClick={() => decide(record, 'verify')} className="rounded bg-blue-700 px-2 py-1.5 font-bold text-white disabled:opacity-50">Verify &amp; record</button><button type="button" disabled={busyId === record._id} onClick={() => decide(record, 'verify', false)} className="rounded border border-red-200 p-1.5 text-red-700 disabled:opacity-50" aria-label={`Reject ${record.returnNumber}`}><X className="h-4 w-4" /></button></div> : <span className="text-slate-400">-</span>}</td></tr>)}</tbody></table></div>}
      </section>
      {returns.length > 0 && <section className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-3"><label className="min-w-[220px] flex-1 text-[10px] font-bold text-slate-600">Review a return<select value={selectedReturnId} onChange={(event) => setSelectedReturnId(event.target.value)} className="mt-1 block h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal"><option value="">Select a return record</option>{returns.map((record) => <option key={record._id} value={record._id}>{record.returnNumber} · {record.item?.name || 'Material'} · {statusLabels[record.status] || record.status}</option>)}</select></label><button type="button" onClick={() => setReviewOpen(true)} disabled={!selectedReturn} className="h-9 rounded-md bg-[#0d6847] px-4 text-xs font-bold text-white hover:bg-[#09583b] disabled:cursor-not-allowed disabled:opacity-40">Open review</button><p className="text-[10px] text-slate-500">Review the reason, inspection history, and any pending decision.</p></section>}
      {selectedReturn && reviewOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setReviewOpen(false)}><section role="dialog" aria-modal="true" aria-labelledby="return-review-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl"><header className="sticky top-0 flex items-start justify-between gap-4 border-b border-slate-200 bg-white p-4"><div><p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">Return review</p><h2 id="return-review-title" className="mt-1 text-lg font-extrabold text-slate-900">{selectedReturn.returnNumber}</h2><p className="mt-1 text-xs text-slate-500">Request {selectedReturn.request?.requestCode || '-'} · {selectedReturn.item?.name || 'Material'}</p></div><button type="button" onClick={() => setReviewOpen(false)} aria-label="Close return review" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button></header><div className="space-y-4 p-4"><section className="grid gap-3 rounded-lg bg-slate-50 p-3 text-xs sm:grid-cols-3"><p><span className="block text-[10px] text-slate-500">Requester</span><b>{selectedReturn.requester?.name || 'Requester'}</b></p><p><span className="block text-[10px] text-slate-500">Quantity returned</span><b>{selectedReturn.quantity} {selectedReturn.item?.unit || ''} of {selectedReturn.issuedQuantity}</b></p><p><span className="block text-[10px] text-slate-500">Reported condition</span><b>{conditions.find(([value]) => value === selectedReturn.reportedCondition)?.[1] || selectedReturn.reportedCondition}</b></p><div className="sm:col-span-3"><span className="block text-[10px] text-slate-500">Requester reason</span><p className="mt-1 text-slate-800">{selectedReturn.reason}</p></div></section><section><h3 className="text-xs font-bold text-slate-800">Verification history</h3><ol className="mt-2 space-y-2">{(selectedReturn.verificationTrail || []).map((entry, index) => <li key={`${entry.action}-${entry.actedAt}-${index}`} className="flex gap-3 border-l-2 border-emerald-200 pl-3"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-600" /><div className="min-w-0 pb-2"><p className="text-[11px] font-bold text-slate-800">{entry.action === 'submitted' ? 'Return submitted' : entry.action === 'received' ? 'Storekeeper inspected' : entry.action === 'verified' ? 'Clerk verified' : 'Return rejected'} <span className="font-normal text-slate-500">by {entry.actor?.name || entry.role}</span></p>{entry.condition && <p className="mt-1 text-[10px] text-slate-600">Condition: {conditions.find(([value]) => value === entry.condition)?.[1] || entry.condition}</p>}{entry.comments && <p className="mt-1 text-[10px] text-slate-600">{entry.comments}</p>}<p className="mt-1 text-[9px] text-slate-400">{new Date(entry.actedAt).toLocaleString()}</p></div></li>)}</ol></section>
        {(user?.role === 'storekeeper' && selectedReturn.status === 'pending_storekeeper_verification' || user?.role === 'clerk' && selectedReturn.status === 'pending_clerk_verification') && <section className="rounded-lg border border-slate-200 p-3"><h3 className="text-xs font-bold text-slate-800">{user?.role === 'storekeeper' ? 'Store inspection' : 'Clerk verification'}</h3>{user?.role === 'storekeeper' && <label className="mt-3 block text-[10px] font-bold text-slate-700">Inspected condition<select value={inspectionConditions[selectedReturn._id] || selectedReturn.reportedCondition} onChange={(event) => setInspectionConditions((current) => ({ ...current, [selectedReturn._id]: event.target.value }))} className="mt-1 block h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs">{conditions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>}<label className="mt-3 block text-[10px] font-bold text-slate-700">Decision note<textarea maxLength={1000} rows="3" value={decisionComments[selectedReturn._id] || ''} onChange={(event) => setDecisionComments((current) => ({ ...current, [selectedReturn._id]: event.target.value }))} placeholder="Add inspection details; required to reject" className="mt-1 block w-full resize-y rounded-md border border-slate-200 p-2 text-xs font-normal outline-none focus:border-emerald-600" /></label><div className="mt-3 flex flex-wrap justify-end gap-2"><button type="button" onClick={() => void decide(selectedReturn, user?.role === 'storekeeper' ? 'receive' : 'verify', false)} disabled={busyId === selectedReturn._id || !decisionComments[selectedReturn._id]?.trim()} className="rounded-md border border-rose-200 px-3 py-2 text-[10px] font-bold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40">Reject return</button><button type="button" onClick={() => void decide(selectedReturn, user?.role === 'storekeeper' ? 'receive' : 'verify')} disabled={busyId === selectedReturn._id} className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-3 py-2 text-[10px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50"><Check className="h-3.5 w-3.5" />{busyId === selectedReturn._id ? 'Saving...' : user?.role === 'storekeeper' ? 'Send to Clerk' : 'Verify and record'}</button></div></section>}
        <p className="text-[10px] text-slate-500">A rejected return releases its reserved quantity. Inventory changes only after Clerk verification.</p></div></section></div>}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs"><span className="text-slate-500">Showing {firstRecord}-{lastRecord} of {pagination.total} returns</span><div className="flex flex-wrap items-center gap-2"><label className="flex items-center gap-2 font-semibold text-slate-600">Rows<select value={pagination.limit} onChange={(event) => setPagination((current) => ({ ...current, page: 1, limit: Number(event.target.value) }))} className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs"><option value="10">10</option><option value="25">25</option><option value="50">50</option></select></label><button type="button" onClick={() => void refreshReturns(pagination.page - 1)} disabled={refreshing || pagination.page <= 1 || !pagination.total} className="rounded-md border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Previous</button><span className="min-w-20 text-center font-bold text-slate-700">Page {pagination.page} of {pageCount}</span><button type="button" onClick={() => void refreshReturns(pagination.page + 1)} disabled={refreshing || pagination.page >= pageCount || !pagination.total} className="rounded-md border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Next</button></div></div>
    </div>
  </Container>;
}