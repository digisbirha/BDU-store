import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Eye, Loader2, RefreshCw, Search, UserRound, X } from 'lucide-react';
import requestService from '../../services/requestService';
import userService from '../../services/userService';
import { DEPARTMENTS, NATURAL_SCIENCE_DEPARTMENTS, ROLES, SOCIAL_SCIENCE_DEPARTMENTS, STAFF_DEPARTMENTS } from '../../utils/constants';

const statusLabels = {
  'Pending Property Admin Authorization': 'Pending Property Admin Authorization',
  'Pending Clerk Printing': 'Pending Clerk Printing',
  'Pending Storekeeper Processing': 'Pending Storekeeper Processing',
  'Partially Issued': 'Partially Issued',
  'Fully Issued': 'Fully Issued',
  'Rejected by Head': 'Rejected by Head',
  'Rejected by Property Admin': 'Rejected by Property Admin',
  approved_head: 'Approved by Head',
  pending_authorization: 'Pending Property Admin Authorization',
  authorized: 'Authorized',
  assigned: 'Assigned',
  ready: 'Ready for Issue',
  partially_issued: 'Partially Issued',
};
const authorizationStatuses = ['Pending Property Admin Authorization', 'approved_head', 'pending_authorization'];
const propertyDecisions = (request) => (request.approvalTrail || []).filter((entry) => entry.role === ROLES.PROPERTY_ADMIN && ['authorize', 'reject'].includes(entry.action));
const quantityTotal = (request, field) => request.quantitySummary?.[field] || request.items?.reduce((total, line) => total + Number(line[field] || 0), 0) || 0;
const formatDate = (value) => value ? new Date(value).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Not recorded';

export default function PropertyAdminRequestWorkflow({ mode }) {
  const [requests, setRequests] = useState([]);
  const [authorizationHistory, setAuthorizationHistory] = useState([]);
  const [storekeepers, setStorekeepers] = useState([]);
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('All Departments');
  const [page, setPage] = useState(1);
  const pageSize = 8;
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState(null);
  const [authorizationComments, setAuthorizationComments] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [decisionComments, setDecisionComments] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [queueResponse, historyResponse] = await Promise.all([
        requestService.getPropertyAdminQueue(),
        mode === 'authorize' ? requestService.getPropertyAdminHistory() : Promise.resolve(null),
      ]);
      setRequests(queueResponse.data.data || []);
      if (mode === 'authorize') setAuthorizationHistory(historyResponse?.data.data || []);
      if (mode === 'assign') {
        const usersResponse = await userService.storekeepers();
        setStorekeepers(usersResponse.data.data || []);
      }
      setNotice('');
    } catch (error) {
      setNotice(error.response?.data?.message || 'Unable to load the request workflow.');
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    queueMicrotask(() => { void load(); });
  }, [load]);

  const visible = useMemo(() => requests.filter((request) => {
    const text = `${request.requestId} ${request.requester?.name || ''} ${request.department || ''} ${request.purpose || request.requestTitle || ''} ${request.items?.map((line) => line.item?.name).join(' ') || ''}`.toLowerCase();
    if (!text.includes(query.toLowerCase())) return false;
    if (department === 'All Social Sciences' && !SOCIAL_SCIENCE_DEPARTMENTS.includes(request.department)) return false;
    if (department === 'All Natural Sciences' && !NATURAL_SCIENCE_DEPARTMENTS.includes(request.department)) return false;
    if (department === 'All Staff' && !STAFF_DEPARTMENTS.includes(request.department)) return false;
    if (!['All Departments', 'All Staff', 'All Social Sciences', 'All Natural Sciences'].includes(department) && request.department !== department) return false;
    return mode === 'authorize'
      ? authorizationStatuses.includes(request.status)
      : request.status === 'Pending Clerk Printing' || request.status === 'authorized' && Boolean(request.clerkVerifiedAt);
  }), [department, mode, query, requests]);
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pagedRequests = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const openReview = (request) => {
    setSelected(request);
    setAuthorizationComments('');
    setRejectionReason('');
    setDecisionComments('');
    setNotice('');
  };

  const update = async (request, action, storekeeperId) => {
    if (action === 'reject' && !rejectionReason.trim()) {
      setNotice('A rejection reason is required.');
      return;
    }
    setWorkingId(request._id);
    setNotice('');
    try {
      const response = action === 'authorize'
        ? await requestService.authorize(request._id, { comments: authorizationComments.trim() })
        : action === 'reject'
          ? await requestService.rejectAuthorization(request._id, rejectionReason.trim(), decisionComments.trim())
          : await requestService.assign(request._id, storekeeperId);
      const updatedRequest = response.data.data;
      setRequests((current) => current.map((entry) => entry._id === request._id ? { ...entry, ...updatedRequest } : entry));
      setNotice(action === 'authorize' ? `${request.requestId} authorized.` : action === 'reject' ? `${request.requestId} rejected.` : `${request.requestId} assigned to the Storekeeper.`);
      if (action !== 'assign') setAuthorizationHistory((current) => [updatedRequest, ...current.filter((entry) => entry._id !== request._id)]);
      if (action !== 'assign') setSelected(null);
    } catch (error) {
      setNotice(error.response?.data?.message || 'The request action could not be completed.');
    } finally {
      setWorkingId('');
    }
  };

  const headApproval = selected?.approvalTrail?.find((entry) => entry.role === ROLES.HEAD && entry.action === 'approve');

  return (
    <div className="w-full max-w-none space-y-5 p-5 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-emerald-700">Property Administration <span className="px-1 text-slate-400">›</span> {mode === 'authorize' ? 'Authorize Requests' : 'Assign to Storekeeper'}</p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">{mode === 'authorize' ? 'Authorize Requests' : 'Assign to Storekeeper'}</h2>
          <p className="mt-1 text-[11px] text-slate-500">{mode === 'authorize' ? 'Review Head-approved requests, record a decision, and send authorized requests to Clerk printing.' : 'Assign authorized requests to an active Storekeeper before Clerk printing.'}</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />Refresh</button>
      </div>
      {notice && <p role="status" className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700">{notice}</p>}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <label className="relative block min-w-[260px] flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search request, employee, department, or purpose" className="h-9 w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs" /></label>
          <label className="text-[10px] font-bold text-slate-600">Department<select value={department} onChange={(event) => { setDepartment(event.target.value); setPage(1); }} className="mt-1 block h-9 min-w-[210px] rounded-md border border-slate-200 bg-white px-2 text-xs font-normal text-slate-800"><option>All Departments</option><option>All Social Sciences</option><option>All Natural Sciences</option>{DEPARTMENTS.map((value) => <option key={value}>{value}</option>)}</select></label>
        </div>
        <p className="mt-3 text-[11px] font-semibold text-slate-500">{visible.length} request{visible.length === 1 ? '' : 's'} ready in this {mode === 'authorize' ? 'authorization' : 'assignment'} view</p>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[960px] text-left text-sm"><thead className="bg-slate-50"><tr>{['Request', 'Employee', 'Department', 'Materials', 'Requested', 'Approved', 'Status', 'Action'].map((heading) => <th key={heading} className="px-3 py-2">{heading}</th>)}</tr></thead><tbody>
          {loading ? <tr><td colSpan="8" className="px-3 py-8 text-center text-slate-500"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr> : visible.length === 0 ? <tr><td colSpan="8" className="px-3 py-8 text-center text-slate-500">No requests in this workflow stage.</td></tr> : pagedRequests.map((request) => <tr key={request._id} className="border-t border-slate-100"><td className="px-3 py-3 font-bold">{request.requestId}</td><td className="px-3 py-3">{request.requester?.name || 'Unknown'}</td><td className="px-3 py-3">{request.department}</td><td className="px-3 py-3">{request.items?.map((line) => line.item?.name).filter(Boolean).join(', ') || 'Material request'}</td><td className="px-3 py-3">{quantityTotal(request, 'requestedQuantity')}</td><td className="px-3 py-3">{quantityTotal(request, 'approvedQuantity')}</td><td className="px-3 py-3">{statusLabels[request.status] || request.status}</td><td className="px-3 py-3">{mode === 'authorize' ? <button type="button" onClick={() => openReview(request)} className="inline-flex items-center gap-1 rounded-md border border-emerald-200 px-3 py-2 text-[10px] font-bold text-emerald-700 hover:bg-emerald-50"><Eye className="h-3.5 w-3.5" />Review</button> : <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600"><UserRound className="h-3.5 w-3.5" /><select disabled={workingId === request._id} defaultValue={request.assignedStorekeeper?._id || ''} onChange={(event) => { if (event.target.value) void update(request, 'assign', event.target.value); }} className="h-8 rounded border border-slate-200 px-2 text-[10px]"><option value="">Select Storekeeper</option>{storekeepers.map((user) => <option key={user._id} value={user._id}>{user.name}</option>)}</select></label>}</td></tr>)}
        </tbody></table></div>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500"><span>Showing {visible.length ? (currentPage - 1) * pageSize + 1 : 0}-{Math.min(currentPage * pageSize, visible.length)} of {visible.length}</span><div className="flex items-center gap-2"><button type="button" disabled={currentPage === 1} onClick={() => setPage((value) => value - 1)} className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40">Previous</button><span>Page {currentPage} of {pageCount}</span><button type="button" disabled={currentPage === pageCount} onClick={() => setPage((value) => value + 1)} className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40">Next</button></div></div>
      </section>

      {mode === 'authorize' && <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">Audit trail</p><h3 className="mt-1 text-sm font-extrabold text-slate-900">Authorization history</h3></div>{authorizationHistory.length ? <div className="space-y-3">{authorizationHistory.map((request) => <details key={request._id} className="rounded-lg border border-slate-100 bg-slate-50 p-3"><summary className="cursor-pointer text-xs font-bold text-slate-800">{request.requestId} · {request.requester?.name || 'Unknown requester'} · {statusLabels[request.status] || request.status}</summary><div className="mt-3 space-y-2">{propertyDecisions(request).slice().reverse().map((entry, index) => <article key={`${entry.approvalDate || index}-${entry.action}`} className="rounded-md border border-slate-200 bg-white p-3"><div className="flex flex-wrap justify-between gap-2 text-xs"><b>{entry.action === 'authorize' ? 'Authorized' : 'Rejected'} by {entry.approver?.name || 'Property Admin'}</b><span className="text-slate-500">{formatDate(entry.approvalDate)}</span></div>{entry.rejectionReason && <p className="mt-2 whitespace-pre-wrap text-xs text-rose-700"><b>Rejection reason:</b> {entry.rejectionReason}</p>}{entry.comments && <p className="mt-2 whitespace-pre-wrap text-xs text-slate-600"><b>Comment:</b> {entry.comments}</p>}</article>)}</div></details>)}</div> : <p className="text-xs text-slate-500">No Property Admin decisions have been recorded yet.</p>}</section>}

      {selected && <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onClick={() => setSelected(null)}><div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="property-review-title" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-700">Property Admin authorization review</p><h3 id="property-review-title" className="mt-1 text-xl font-extrabold text-slate-900">{selected.requestId}</h3><p className="mt-1 text-xs text-slate-500">Submitted {formatDate(selected.requestDate || selected.createdAt)}</p></div><button type="button" onClick={() => setSelected(null)} aria-label="Close authorization review" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button></div>
        <section className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4"><h4 className="text-xs font-extrabold text-slate-800">Requester and department</h4><div className="mt-3 grid gap-3 text-xs sm:grid-cols-2"><p><span className="text-slate-500">Name:</span> <b>{selected.requester?.name || 'Unknown'}</b></p><p><span className="text-slate-500">Employee ID:</span> <b>{selected.requester?.employeeId || 'Not provided'}</b></p><p><span className="text-slate-500">Email:</span> <b>{selected.requester?.email || 'Not provided'}</b></p><p><span className="text-slate-500">Department:</span> <b>{selected.department || selected.requester?.department || 'Not set'}</b></p></div></section>
        <section className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4"><h4 className="text-xs font-extrabold text-slate-800">Purpose and justification</h4><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-700">{selected.purpose || selected.requestTitle || 'No purpose provided.'}</p>{selected.justification && <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-600"><b>Justification:</b> {selected.justification}</p>}</section>
        <section className="mt-4 rounded-xl border border-violet-100 bg-violet-50/50 p-4"><h4 className="text-xs font-extrabold text-slate-800">Department Head approval</h4><div className="mt-3 grid gap-2 text-xs sm:grid-cols-2"><p><span className="text-slate-500">Approved by:</span> <b>{selected.headApprovedBy?.name || headApproval?.approver?.name || selected.responsibleHead?.name || 'Department Head'}</b></p><p><span className="text-slate-500">Approved on:</span> <b>{formatDate(selected.headApprovedAt || headApproval?.approvalDate)}</b></p></div>{(selected.headApprovalComments || headApproval?.comments) && <p className="mt-2 whitespace-pre-wrap text-xs text-slate-600"><b>Head comments:</b> {selected.headApprovalComments || headApproval.comments}</p>}</section>
        <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr><th className="px-3 py-2">Material</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Requested</th><th className="px-3 py-2">Head approved</th><th className="px-3 py-2">Unit</th></tr></thead><tbody>{selected.items?.map((line) => <tr key={line._id} className="border-t border-slate-100"><td className="px-3 py-3 font-semibold">{line.item?.name || 'Unknown item'}</td><td className="px-3 py-3">{line.item?.materialType || '-'}</td><td className="px-3 py-3">{line.requestedQuantity}</td><td className="px-3 py-3 font-bold text-emerald-700">{line.approvedQuantity || 0}</td><td className="px-3 py-3">{line.item?.unit || '-'}</td></tr>)}</tbody></table></div>
        {selected.approvalTrail?.length > 0 && <section className="mt-5 rounded-xl border border-slate-200 p-4"><h4 className="text-xs font-extrabold text-slate-800">Approval history</h4><div className="mt-3 space-y-2">{[...selected.approvalTrail].reverse().map((entry, index) => <article key={`${entry.approvalDate || index}-${entry.action}`} className="rounded-lg bg-slate-50 p-3"><div className="flex flex-wrap justify-between gap-2 text-xs"><b>{entry.action === 'reject' ? 'Rejected' : entry.action === 'authorize' ? 'Authorized' : 'Approved'} by {entry.approver?.name || (entry.role === ROLES.HEAD ? 'Department Head' : 'Property Admin')}</b><span className="text-slate-500">{formatDate(entry.approvalDate)}</span></div>{entry.rejectionReason && <p className="mt-2 whitespace-pre-wrap text-xs text-rose-700"><b>Rejection reason:</b> {entry.rejectionReason}</p>}{entry.comments && <p className="mt-2 whitespace-pre-wrap text-xs text-slate-600"><b>Comment:</b> {entry.comments}</p>}</article>)}</div></section>}
        <section className="mt-5 grid gap-3 sm:grid-cols-2"><label className="text-[11px] font-bold text-slate-700">Authorization comments<textarea value={authorizationComments} onChange={(event) => setAuthorizationComments(event.target.value)} rows="3" className="mt-1.5 w-full rounded-lg border border-slate-200 p-3 text-xs font-normal outline-none focus:border-emerald-500" placeholder="Add a note for the Clerk and requester." /></label><div className="space-y-3"><label className="block text-[11px] font-bold text-slate-700">Rejection reason <span className="font-normal text-slate-500">(required to reject)</span><textarea value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} rows="2" className="mt-1.5 w-full rounded-lg border border-slate-200 p-3 text-xs font-normal outline-none focus:border-rose-500" placeholder="Explain why this request cannot be authorized." /></label><label className="block text-[11px] font-bold text-slate-700">Rejection comments (optional)<textarea value={decisionComments} onChange={(event) => setDecisionComments(event.target.value)} rows="2" className="mt-1.5 w-full rounded-lg border border-slate-200 p-3 text-xs font-normal outline-none focus:border-rose-500" placeholder="Add context for the requester and Department Head." /></label></div></section>
        {notice && <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{notice}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-2"><button type="button" disabled={workingId === selected._id} onClick={() => void update(selected, 'reject')} className="rounded-lg border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-700 disabled:opacity-50">{workingId === selected._id ? 'Saving...' : 'Reject request'}</button><button type="button" disabled={workingId === selected._id} onClick={() => void update(selected, 'authorize')} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">{workingId === selected._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Authorize request</button></div>
      </div></div>}
    </div>
  );
}
