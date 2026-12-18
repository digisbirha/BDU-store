import { useMemo, useState } from 'react';
import { Check, Eye, Filter, Loader2, Search, X } from 'lucide-react';
import { isHeadApprovedRequest, REQUEST_STATUS } from '../../utils/constants';
import DashboardPagination from './DashboardPagination';

const formatDate = (value) => value ? new Date(value).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Not recorded';
const totalQuantity = (request, field) => request.quantitySummary?.[field] || request.items?.reduce((total, line) => total + Number(line[field] || 0), 0) || 0;
const pendingStatuses = [REQUEST_STATUS.PENDING_HEAD_APPROVAL, 'Pending Head Approval'];

function Priority({ value }) {
  const tone = value === 'High' ? 'bg-red-50 text-red-700' : value === 'Low' ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-700';
  return <span className={`rounded-md px-2 py-1 text-[10px] font-bold ${tone}`}>{value || 'Medium'}</span>;
}

export default function HeadPendingRequestsWorkspace({ requests = [], onDecision, department, loading, error }) {
  const [query, setQuery] = useState('');
  const [priority, setPriority] = useState('All Priorities');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [quantities, setQuantities] = useState({});
  const [comments, setComments] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [workingId, setWorkingId] = useState('');
  const [notice, setNotice] = useState('');
  const pending = requests.filter((request) => pendingStatuses.includes(request.status));
  const filteredRequests = useMemo(() => pending.filter((request) => {
    const text = `${request.requestId} ${request.requester?.name || ''} ${request.department || ''} ${request.purpose || request.requestTitle || ''} ${request.items?.map((line) => line.item?.name).join(' ') || ''}`.toLowerCase();
    return text.includes(query.toLowerCase()) && (priority === 'All Priorities' || request.priority === priority);
  }), [pending, priority, query]);
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visible = filteredRequests.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const decided = requests.filter((request) => !pendingStatuses.includes(request.status));

  const openReview = (request) => {
    setSelected(request);
    setComments('');
    setRejectionReason('');
    setNotice('');
  };

  const decide = async (status) => {
    if (!selected) return;
    if (status === 'Rejected' && !rejectionReason.trim()) {
      setNotice('A rejection reason is required.');
      return;
    }
    const approvedQuantities = status === 'Approved'
      ? Object.fromEntries((selected.items || []).map((line) => [line._id, Number(quantities[selected._id]?.[line._id] ?? line.requestedQuantity)]))
      : {};
    setWorkingId(selected._id);
    setNotice('');
    try {
      const saved = await onDecision(selected._id, status, approvedQuantities, rejectionReason.trim(), comments.trim());
      if (!saved) throw new Error('The decision could not be saved.');
      setNotice(`${selected.requestId} ${status.toLowerCase()} successfully.`);
      setSelected(null);
    } catch (decisionError) {
      setNotice(decisionError.message || 'The decision could not be saved. Please try again.');
    } finally {
      setWorkingId('');
    }
  };

  const updateQuantity = (requestId, lineId, value) => setQuantities((current) => ({ ...current, [requestId]: { ...(current[requestId] || {}), [lineId]: value } }));

  return <div className="min-h-[calc(100vh-72px)] bg-[#fbfaff] px-5 py-6 lg:px-8"><div className="mx-auto max-w-[1280px] space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-700">Head approval workspace · {department || 'Department unavailable'}</p><h2 className="mt-1 text-2xl font-extrabold text-[#2b2050]">Pending Requests</h2><p className="mt-1 text-xs text-slate-500">Review requester details, purpose, materials, quantities, and approval history before deciding.</p></div><span className="rounded-full border border-violet-200 bg-violet-50 px-3 py-2 text-[10px] font-bold text-violet-800">Live department queue</span></div>
    {(error || notice) && <p role="status" className={`rounded-lg px-4 py-3 text-xs font-semibold ${error ? 'border border-red-200 bg-red-50 text-red-700' : 'border border-blue-200 bg-blue-50 text-blue-700'}`}>{error || notice}</p>}
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><div className="rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="text-[10px] font-bold uppercase text-amber-700">Needs review</p><p className="mt-2 text-3xl font-black text-amber-900">{pending.length}</p><p className="mt-1 text-[10px] text-amber-700">Awaiting Head approval</p></div><div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-[10px] font-bold uppercase text-emerald-700">Approved</p><p className="mt-2 text-3xl font-black text-emerald-900">{decided.filter(isHeadApprovedRequest).length}</p><p className="mt-1 text-[10px] text-emerald-700">In this department queue</p></div><div className="rounded-xl border border-red-200 bg-red-50 p-4"><p className="text-[10px] font-bold uppercase text-red-700">Rejected</p><p className="mt-2 text-3xl font-black text-red-900">{decided.filter((request) => [REQUEST_STATUS.HEAD_REJECTED, 'Rejected by Head'].includes(request.status)).length}</p><p className="mt-1 text-[10px] text-red-700">Recorded outcomes</p></div><div className="rounded-xl border border-blue-200 bg-blue-50 p-4"><p className="text-[10px] font-bold uppercase text-blue-700">Requested units</p><p className="mt-2 text-3xl font-black text-blue-900">{pending.reduce((total, request) => total + totalQuantity(request, 'requestedQuantity'), 0)}</p><p className="mt-1 text-[10px] text-blue-700">Awaiting approval</p></div></section>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="grid gap-3 lg:grid-cols-[1fr_220px_auto]"><label className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search request, employee, department, or item" className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-violet-500" /></label><select value={priority} onChange={(event) => setPriority(event.target.value)} className="h-10 rounded-lg border border-slate-200 px-3 text-xs"><option>All Priorities</option><option>High</option><option>Medium</option><option>Low</option></select><button type="button" onClick={() => { setQuery(''); setPriority('All Priorities'); }} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600"><Filter className="h-3.5 w-3.5" />Clear filters</button></div></section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[980px] text-left text-xs"><thead className="bg-[#faf9ff] text-[10px] uppercase tracking-wide text-slate-500"><tr>{['Request', 'Requested by', 'Department', 'Materials', 'Requested', 'Priority', 'Action'].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead><tbody>{loading ? <tr><td colSpan="7" className="px-3 py-12 text-center text-slate-500"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr> : visible.length === 0 ? <tr><td colSpan="7" className="px-3 py-12 text-center text-slate-500">No requests require your approval.</td></tr> : visible.map((request) => <tr key={request._id} className="border-t border-slate-100 hover:bg-violet-50/30"><td className="px-3 py-3 font-bold">{request.requestId}</td><td className="px-3 py-3">{request.requester?.name || 'Unknown'}</td><td className="px-3 py-3 text-slate-600">{request.department}</td><td className="max-w-[240px] truncate px-3 py-3">{request.items?.map((line) => line.item?.name).filter(Boolean).join(', ') || 'Material request'}</td><td className="px-3 py-3">{totalQuantity(request, 'requestedQuantity')}</td><td className="px-3 py-3"><Priority value={request.priority} /></td><td className="px-3 py-3"><button type="button" onClick={() => openReview(request)} className="inline-flex items-center gap-1 rounded-md border border-violet-200 px-3 py-2 text-[10px] font-bold text-violet-700 hover:bg-violet-50"><Eye className="h-3.5 w-3.5" />Review</button></td></tr>)}</tbody></table></div><div className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">Showing {visible.length} of {pending.length} requests in {department || 'your department'}</div></section>
    {selected && <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/35 p-4" role="presentation" onClick={() => setSelected(null)}><div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="pending-review-title" onClick={(event) => event.stopPropagation()}>
      <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-violet-700">Department Head review</p><h3 id="pending-review-title" className="mt-1 text-xl font-extrabold text-slate-900">{selected.requestId}</h3><p className="mt-1 text-xs text-slate-500">Submitted {formatDate(selected.requestDate || selected.createdAt)}</p></div><button type="button" onClick={() => setSelected(null)} aria-label="Close request review" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button></div>
      <section className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4"><h4 className="text-xs font-extrabold text-slate-800">Requester information</h4><div className="mt-3 grid gap-3 text-xs sm:grid-cols-2"><p><span className="text-slate-500">Name:</span> <b>{selected.requester?.name || 'Unknown'}</b></p><p><span className="text-slate-500">Employee ID:</span> <b>{selected.requester?.employeeId || 'Not provided'}</b></p><p><span className="text-slate-500">Email:</span> <b>{selected.requester?.email || 'Not provided'}</b></p><p><span className="text-slate-500">Department:</span> <b>{selected.department || selected.requester?.department || 'Not set'}</b></p></div></section>
      <section className="mt-4 rounded-xl border border-violet-100 bg-violet-50/50 p-4"><h4 className="text-xs font-extrabold text-slate-800">Request purpose</h4><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-700">{selected.purpose || selected.requestTitle || 'No purpose provided.'}</p>{selected.justification && <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-600"><b>Justification:</b> {selected.justification}</p>}</section>
      <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[540px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr><th className="px-3 py-2">Material</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Requested</th><th className="px-3 py-2">Approved quantity</th><th className="px-3 py-2">Unit</th></tr></thead><tbody>{selected.items?.map((line) => <tr key={line._id} className="border-t border-slate-100"><td className="px-3 py-3 font-semibold">{line.item?.name || 'Unknown item'}</td><td className="px-3 py-3">{line.item?.materialType || 'Unknown'}</td><td className="px-3 py-3">{line.requestedQuantity}</td><td className="px-3 py-3"><label className="sr-only" htmlFor={`approved-${selected._id}-${line._id}`}>Approved quantity</label><input id={`approved-${selected._id}-${line._id}`} type="number" min="1" max={line.requestedQuantity} value={quantities[selected._id]?.[line._id] ?? line.requestedQuantity} onChange={(event) => updateQuantity(selected._id, line._id, event.target.value)} className="h-9 w-24 rounded-md border border-slate-200 px-2 text-xs" /></td><td className="px-3 py-3">{line.item?.unit || '-'}</td></tr>)}</tbody></table></div>
      {selected.approvalTrail?.length > 0 && <section className="mt-5 rounded-xl border border-slate-200 p-4"><h4 className="text-xs font-extrabold text-slate-800">Approval history</h4><div className="mt-3 space-y-3">{[...selected.approvalTrail].reverse().map((entry, index) => <article key={`${entry.approvalDate || index}-${entry.action}`} className="rounded-lg bg-slate-50 p-3"><div className="flex flex-wrap justify-between gap-2 text-xs"><b>{entry.action === 'reject' ? 'Rejected' : 'Approved'} by {entry.approver?.name || (entry.role === 'head' ? 'Department Head' : 'Property Admin')}</b><span className="text-slate-500">{formatDate(entry.approvalDate)}</span></div>{entry.rejectionReason && <p className="mt-2 text-xs text-rose-700"><b>Rejection reason:</b> {entry.rejectionReason}</p>}{entry.comments && <p className="mt-2 whitespace-pre-wrap text-xs text-slate-600"><b>Comment:</b> {entry.comments}</p>}</article>)}</div></section>}
      <section className="mt-5 grid gap-3 sm:grid-cols-2"><label className="text-[11px] font-bold text-slate-700">Comments (optional)<textarea value={comments} onChange={(event) => setComments(event.target.value)} rows="3" className="mt-1.5 w-full rounded-lg border border-slate-200 p-3 text-xs font-normal outline-none focus:border-violet-500" placeholder="Add a note for the requester or next approver." /></label><label className="text-[11px] font-bold text-slate-700">Rejection reason <span className="font-normal text-slate-500">(required to reject)</span><textarea value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} rows="3" className="mt-1.5 w-full rounded-lg border border-slate-200 p-3 text-xs font-normal outline-none focus:border-rose-500" placeholder="Explain why this request cannot be approved." /></label></section>
      {notice && <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{notice}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2"><button type="button" disabled={workingId === selected._id} onClick={() => void decide('Rejected')} className="inline-flex items-center gap-2 rounded-lg border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-700 disabled:opacity-50"><X className="h-4 w-4" />{workingId === selected._id ? 'Saving...' : 'Reject request'}</button><button type="button" disabled={workingId === selected._id} onClick={() => void decide('Approved')} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">{workingId === selected._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Approve request</button></div>
    </div></div>}
    <DashboardPagination page={currentPage} pageCount={pageCount} total={filteredRequests.length} pageSize={pageSize} onPageChange={setPage} />
  </div></div>;
}
