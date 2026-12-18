import { useEffect, useState } from 'react';
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  Filter,
  PackageCheck,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { DEPARTMENTS } from '../../utils/constants';
import { getRequest, getRequestTracking } from '../../services/requestService';
import { ROLE_PERMISSIONS } from '../../../../shared/rolePermissions.js';

const initialFilters = { requestNumber: '', requester: '', department: '', status: '', from: '', to: '' };
const statusOptions = [
  'Pending Head Approval',
  'Rejected by Head',
  'Pending Property Admin Authorization',
  'Rejected by Property Admin',
  'Pending Clerk Printing',
  'Pending Storekeeper Processing',
  'Partially Issued',
  'Fully Issued',
  'Completed',
  'draft',
  'pending_clerk_verification',
  'returned_for_correction',
  'pending_head_approval',
  'approved_head',
  'rejected_head',
  'pending_authorization',
  'authorized',
  'assigned',
  'ready',
  'partially_issued',
  'issued',
  'transaction_recorded',
  'completed',
  'cancelled',
];
const readableStatus = (status = '') => ({
  pending_head_approval: 'Pending Head Approval',
  approved_head: 'Approved by Head',
  rejected_head: 'Rejected by Head',
  pending_authorization: 'Pending Property Admin Authorization',
  pending_clerk_verification: 'Pending Clerk Verification',
  returned_for_correction: 'Returned for Correction',
  authorized: 'Authorized',
  assigned: 'Assigned to Storekeeper',
  ready: 'Ready for Issue',
  partially_issued: 'Partially Issued',
  issued: 'Issued',
  transaction_recorded: 'Transaction Recorded',
  completed: 'Completed',
  cancelled: 'Cancelled',
}[status] || status);
const statusTone = (status = '') => {
  if (status.toLowerCase().includes('reject') || status === 'rejected_head') return 'bg-rose-50 text-rose-700 ring-rose-200';
  if (status.toLowerCase().includes('pending') || ['draft', 'pending_authorization', 'returned_for_correction'].includes(status)) return 'bg-amber-50 text-amber-800 ring-amber-200';
  if (status.toLowerCase().includes('partial') || status === 'partially_issued') return 'bg-blue-50 text-blue-700 ring-blue-200';
  if (status.toLowerCase().includes('complete') || status === 'completed') return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  return 'bg-slate-100 text-slate-700 ring-slate-200';
};
const formatDate = (value) => {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Not recorded' : date.toLocaleString();
};
const roleLabels = {
  admin: 'Administrator',
  property_admin: 'Property Administrator',
  head: 'Department Head',
  clerk: 'Clerk',
  storekeeper: 'Storekeeper',
  requester: 'Requester / Employee',
};
const roleLabel = (role) => roleLabels[role] || role || 'Role unavailable';
const effectivePermissionsFor = (user) => {
  const allowed = ROLE_PERMISSIONS[user?.role] || [];
  return Array.isArray(user?.permissions)
    ? user.permissions.filter((permission) => allowed.includes(permission))
    : allowed;
};

function StatCard({ title, value, Icon, tone }) {
  return <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="flex items-start justify-between gap-3">
      <div><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{title}</p><p className="mt-2 text-2xl font-black text-slate-900">{value ?? '—'}</p></div>
      <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${tone}`}><Icon className="h-5 w-5" /></span>
    </div>
  </article>;
}

function StatusBadge({ status }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusTone(status)}`}>{readableStatus(status)}</span>;
}

function RequestDetail({ request, loading, error, onClose, showAccessDetails = false }) {
  const approvalTrail = request?.approvalTrail || [];
  const logs = [...(request?.logs || [])].sort((left, right) => new Date(right.timestamp) - new Date(left.timestamp));
  const issuanceHistory = [...(request?.issuanceHistory || [])].sort((left, right) => new Date(right.recordedAt) - new Date(left.recordedAt));
  const requesterPermissions = effectivePermissionsFor(request?.requester);
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6" role="dialog" aria-modal="true" aria-labelledby="tracking-detail-title">
      <header className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div><p className="text-[10px] font-bold uppercase tracking-widest text-blue-700">Request history</p><h2 id="tracking-detail-title" className="mt-1 text-xl font-black text-slate-900">{request?.requestCode || 'Loading request...'}</h2><p className="mt-1 text-xs text-slate-500">{request?.requester?.name || 'Requester'} · {request?.department || 'Department'}</p></div>
        <button type="button" onClick={onClose} aria-label="Close request details" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
      </header>
      {loading ? <div className="py-12 text-center text-sm text-slate-500"><RefreshCw className="mx-auto mb-2 h-5 w-5 animate-spin" />Loading detailed request history...</div>
        : error ? <p role="alert" className="my-4 rounded-lg bg-rose-50 p-3 text-xs font-semibold text-rose-700">{error}</p>
          : request && <div className="space-y-5 pt-4">
            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg bg-slate-50 p-3"><p className="text-[10px] text-slate-500">Status</p><div className="mt-1"><StatusBadge status={request.status} /></div></div>
              <div className="rounded-lg bg-slate-50 p-3"><p className="text-[10px] text-slate-500">Request date</p><p className="mt-1 text-xs font-bold">{formatDate(request.requestDate)}</p></div>
              <div className="rounded-lg bg-slate-50 p-3"><p className="text-[10px] text-slate-500">Department Head</p><p className="mt-1 text-xs font-bold">{request.responsibleHead?.name || 'Not assigned'}</p></div>
              <div className="rounded-lg bg-slate-50 p-3"><p className="text-[10px] text-slate-500">Property Admin</p><p className="mt-1 text-xs font-bold">{request.authorizedBy?.name || 'Not authorized'}</p></div>
            </section>
            {showAccessDetails && request.requester && (
              <section className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">Requester access profile</h3>
                    <p className="mt-1 text-xs text-slate-600">Current account access; this is not a historical snapshot from when the request was submitted.</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${request.requester.isActive && request.requester.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {request.requester.isActive && request.requester.status === 'active' ? 'Active account' : request.requester.status || 'Status unavailable'}
                  </span>
                </div>
                <p className="mt-3 text-sm font-bold text-slate-800">{roleLabel(request.requester.role)}</p>
                <p className="mt-2 text-[10px] font-bold uppercase text-slate-500">Effective permissions</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {requesterPermissions.length
                    ? requesterPermissions.map((permission) => <span key={permission} className="rounded-full border border-blue-100 bg-white px-2.5 py-1 text-[10px] font-medium text-slate-700">{permission.replace(/_/g, ' ').replace('.', ' / ')}</span>)
                    : <span className="text-xs text-slate-500">No effective permissions recorded for this role.</span>}
                </div>
              </section>
            )}
            <section><h3 className="mb-2 text-sm font-extrabold">Purpose</h3><p className="rounded-lg border border-slate-100 p-3 text-xs leading-5 text-slate-700">{request.purpose || request.requestTitle || 'No purpose recorded.'}</p></section>
            <section><h3 className="mb-2 text-sm font-extrabold">Requested materials</h3><div className="overflow-x-auto rounded-lg border border-slate-100"><table className="w-full min-w-[560px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr>{['Material', 'Requested', 'Approved', 'Issued', 'Remaining'].map((heading) => <th key={heading} className="px-3 py-2">{heading}</th>)}</tr></thead><tbody>{(request.items || []).map((line) => <tr key={line._id} className="border-t border-slate-100"><td className="px-3 py-2 font-semibold">{line.item?.name || 'Material'}</td><td className="px-3 py-2">{line.requestedQuantity}</td><td className="px-3 py-2">{line.approvedQuantity ?? 0}</td><td className="px-3 py-2">{line.issuedQuantity ?? 0}</td><td className="px-3 py-2">{line.remainingQuantity ?? Math.max((line.approvedQuantity || 0) - (line.issuedQuantity || 0), 0)}</td></tr>)}</tbody></table></div></section>
            <section><h3 className="mb-2 text-sm font-extrabold">Approval timeline</h3>{approvalTrail.length ? <ol className="space-y-3">{[...approvalTrail].reverse().map((entry, index) => <li key={`${entry.approvalDate || index}-${entry.action}`} className="relative rounded-lg border border-slate-100 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold">{entry.action === 'reject' ? 'Rejected' : entry.action === 'authorize' ? 'Authorized' : 'Approved'} by {entry.approver?.name || entry.role || 'Workflow reviewer'}</p><time className="text-[10px] text-slate-500">{formatDate(entry.approvalDate)}</time></div>{(entry.rejectionReason || entry.comments) && <p className="mt-2 whitespace-pre-wrap text-xs text-slate-600">{entry.rejectionReason || entry.comments}</p>}</li>)}</ol> : <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">No approval decisions have been recorded.</p>}</section>
            <section><h3 className="mb-2 text-sm font-extrabold">Activity history</h3>{logs.length ? <ol className="space-y-2">{logs.map((entry, index) => <li key={`${entry.timestamp || index}-${entry.action}`} className="flex gap-3 rounded-lg bg-slate-50 p-3"><span className="mt-0.5 text-blue-700"><Activity className="h-4 w-4" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap justify-between gap-2"><p className="text-xs font-bold">{entry.action || 'Request updated'}</p><time className="text-[10px] text-slate-500">{formatDate(entry.timestamp)}</time></div><p className="mt-1 text-[10px] text-slate-500">{entry.performedBy?.name || 'System'}{entry.performedBy?.role ? ` · ${entry.performedBy.role}` : ''}</p>{entry.comments && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">{entry.comments}</p>}</div></li>)}</ol> : <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">No activity history has been recorded.</p>}</section>
            {issuanceHistory.length > 0 && <section><h3 className="mb-2 text-sm font-extrabold">Issuance history</h3><div className="space-y-2">{issuanceHistory.map((issuance, index) => <article key={`${issuance.issuanceKey || index}-${issuance.recordedAt}`} className="rounded-lg border border-slate-100 p-3"><div className="flex flex-wrap justify-between gap-2 text-xs"><b>Recorded by {issuance.recordedBy?.name || 'Storekeeper'}</b><time className="text-slate-500">{formatDate(issuance.recordedAt)}</time></div><p className="mt-2 text-[10px] text-slate-600">{issuance.lines?.map((line) => `${line.item?.name || 'Material'}: ${line.issuedQuantity} issued`).join(' · ')}</p>{issuance.remarks && <p className="mt-1 text-xs text-slate-600">{issuance.remarks}</p>}</article>)}</div></section>}
          </div>}
    </section>
  </div>;
}

export default function MaterialRequestTracking({ showAccessDetails = false }) {
  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getRequestTracking({ ...appliedFilters, page, limit: 10 })
      .then(({ data }) => { if (active) setTracking(data.data); })
      .catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Material request tracking could not be loaded.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [appliedFilters, page]);

  const updateFilter = (field, value) => setFilters((current) => ({ ...current, [field]: value }));
  const applyFilters = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedFilters({ ...filters });
  };
  const clearFilters = () => {
    setFilters(initialFilters);
    setPage(1);
    setAppliedFilters({ ...initialFilters });
  };
  const openRequest = async (request) => {
    setSelectedRequest(request);
    setDetailLoading(true);
    setDetailError('');
    try {
      const { data } = await getRequest(request._id);
      setSelectedRequest(data.data);
    } catch (requestError) {
      setDetailError(requestError.response?.data?.message || 'Detailed request history could not be loaded.');
    } finally {
      setDetailLoading(false);
    }
  };

  const statistics = tracking?.statistics || {};
  const pagination = tracking?.pagination || { page: 1, pages: 1, total: 0 };
  const cards = [
    ['Total Requests', statistics.totalRequests, Activity, 'bg-blue-50 text-blue-700'],
    ['Pending', statistics.pendingRequests, Clock3, 'bg-amber-50 text-amber-700'],
    ['Approved', statistics.approvedRequests, CheckCircle2, 'bg-emerald-50 text-emerald-700'],
    ['Rejected', statistics.rejectedRequests, XCircle, 'bg-rose-50 text-rose-700'],
    ['Partially Issued', statistics.partiallyIssuedRequests, PackageCheck, 'bg-indigo-50 text-indigo-700'],
    ['Completed', statistics.completedRequests, CheckCircle2, 'bg-teal-50 text-teal-700'],
  ];

  return <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-5 lg:p-7">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Live workflow overview</p><h2 className="mt-1 text-2xl font-black text-slate-900">Material Request Tracking</h2><p className="mt-1 text-xs text-slate-500">Track authorized requests, decisions, issuance, and recent activity.</p></div><button type="button" onClick={() => setAppliedFilters((current) => ({ ...current }))} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh</button></header>
    {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"><span>{error}</span><button type="button" onClick={() => setAppliedFilters((current) => ({ ...current }))} className="inline-flex items-center gap-1 font-bold"><RefreshCw className="h-3.5 w-3.5" />Retry</button></div>}
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">{cards.map(([title, value, Icon, tone]) => <StatCard key={title} title={title} value={loading && !tracking ? '…' : value ?? 0} Icon={Icon} tone={tone} />)}</section>
    <form onSubmit={applyFilters} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <label className="text-[10px] font-bold text-slate-600">Request number<input value={filters.requestNumber} onChange={(event) => updateFilter('requestNumber', event.target.value)} placeholder="Search request number" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs font-normal outline-none focus:border-blue-500" /></label>
        <label className="text-[10px] font-bold text-slate-600">Requester<input value={filters.requester} onChange={(event) => updateFilter('requester', event.target.value)} placeholder="Name, email, or employee ID" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs font-normal outline-none focus:border-blue-500" /></label>
        <label className="text-[10px] font-bold text-slate-600">Department<select value={filters.department} onChange={(event) => updateFilter('department', event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"><option value="">All departments</option>{DEPARTMENTS.map((department) => <option key={department} value={department}>{department}</option>)}</select></label>
        <label className="text-[10px] font-bold text-slate-600">Status<select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"><option value="">All statuses</option>{statusOptions.map((status) => <option key={status} value={status}>{readableStatus(status)}</option>)}</select></label>
        <label className="text-[10px] font-bold text-slate-600">From date<input type="date" value={filters.from} onChange={(event) => updateFilter('from', event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs font-normal" /></label>
        <label className="text-[10px] font-bold text-slate-600">To date<input type="date" value={filters.to} onChange={(event) => updateFilter('to', event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs font-normal" /></label>
      </div>
      <div className="mt-3 flex flex-wrap justify-end gap-2"><button type="button" onClick={clearFilters} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"><Filter className="h-3.5 w-3.5" />Clear filters</button><button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"><Search className="h-3.5 w-3.5" />Apply filters</button></div>
    </form>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3"><div><h3 className="text-sm font-extrabold text-slate-900">Request history</h3><p className="mt-1 text-[10px] text-slate-500">Showing records allowed for your role.</p></div><span className="text-[10px] font-semibold text-slate-500">{loading ? 'Loading records…' : `${pagination.total} matching request${pagination.total === 1 ? '' : 's'}`}</span></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr>{['Request number', 'Requester', 'Department', 'Request date', 'Status', 'Updated', 'Details'].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead><tbody>
        {loading && !tracking ? <tr><td colSpan="7" className="px-4 py-14 text-center text-slate-500"><RefreshCw className="mx-auto mb-2 h-5 w-5 animate-spin" />Loading material requests...</td></tr>
          : !tracking?.requests?.length ? <tr><td colSpan="7" className="px-4 py-14 text-center"><div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500"><Search className="h-5 w-5" /></div><p className="mt-3 text-sm font-bold text-slate-700">No requests found</p><p className="mt-1 text-xs text-slate-500">Try changing or clearing the filters.</p></td></tr>
            : tracking.requests.map((request) => <tr key={request._id} className="border-t border-slate-100 hover:bg-blue-50/30"><td className="px-3 py-3 font-bold text-blue-800">{request.requestCode}</td><td className="px-3 py-3"><span className="block font-semibold text-slate-800">{request.requester?.name || 'Unknown requester'}</span>{showAccessDetails && request.requester?.role && <span className="mt-1 block text-[10px] font-medium text-slate-500">{roleLabel(request.requester.role)} · {request.requester.isActive && request.requester.status === 'active' ? 'Active' : request.requester.status || 'Status unavailable'}</span>}</td><td className="px-3 py-3">{request.department}</td><td className="whitespace-nowrap px-3 py-3 text-slate-600">{formatDate(request.requestDate)}</td><td className="px-3 py-3"><StatusBadge status={request.status} /></td><td className="whitespace-nowrap px-3 py-3 text-slate-600">{formatDate(request.updatedAt)}</td><td className="px-3 py-3"><button type="button" onClick={() => void openRequest(request)} className="inline-flex items-center gap-1 rounded-md border border-blue-200 px-2.5 py-1.5 text-[10px] font-bold text-blue-700 hover:bg-blue-50"><Eye className="h-3.5 w-3.5" />View history</button></td></tr>)}
      </tbody></table></div>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>Page {pagination.page || page} of {pagination.pages || 1}</span><div className="flex gap-2"><button type="button" onClick={() => setPage((current) => Math.max(current - 1, 1))} disabled={loading || page <= 1} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1.5 disabled:opacity-40"><ChevronLeft className="h-3 w-3" />Previous</button><button type="button" onClick={() => setPage((current) => Math.min(current + 1, pagination.pages || 1))} disabled={loading || page >= (pagination.pages || 1)} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1.5 disabled:opacity-40">Next<ChevronRight className="h-3 w-3" /></button></div></footer>
    </section>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="mb-3 flex items-center gap-2"><Activity className="h-4 w-4 text-blue-700" /><div><h3 className="text-sm font-extrabold text-slate-900">Recent activities</h3><p className="mt-1 text-[10px] text-slate-500">Latest status changes in your authorized request scope.</p></div><CalendarDays className="ml-auto h-4 w-4 text-slate-400" /></div>{loading && !tracking ? <p className="py-5 text-center text-xs text-slate-500">Loading recent activity...</p> : tracking?.recentActivities?.length ? <ol className="grid gap-2 md:grid-cols-2">{tracking.recentActivities.map((activity, index) => <li key={`${activity.requestId}-${activity.timestamp}-${index}`} className="flex gap-3 rounded-lg bg-slate-50 p-3"><Activity className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" /><div className="min-w-0"><p className="text-xs font-bold text-slate-800">{activity.action} <span className="font-semibold text-blue-700">{activity.requestCode}</span></p><p className="mt-1 text-[10px] text-slate-500">{activity.actor?.name || 'System'} · {activity.department} · {formatDate(activity.timestamp)}</p>{activity.comments && <p className="mt-1 truncate text-[10px] text-slate-600">{activity.comments}</p>}</div></li>)}</ol> : <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">No recent request activity is available.</p>}</section>
    {selectedRequest && <RequestDetail request={selectedRequest} loading={detailLoading} error={detailError} showAccessDetails={showAccessDetails} onClose={() => { setSelectedRequest(null); setDetailError(''); }} />}
  </div>;
}
