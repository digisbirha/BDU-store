/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight, Clock3, Eye, FileText, Package, Plus, Search } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import { acknowledgeRequestReceipt, cancelRequest, submitRequest } from '../../services/requestService';
import documentService from '../../services/documentService';
import Pagination from '../../components/requester/Pagination';
import RequesterPageFooter from '../../components/layout/RequesterPageFooter';
import RequesterSidebar from '../../components/layout/RequesterSidebar';
import RequesterWorkspaceHeader from '../../components/layout/RequesterWorkspaceHeader';

const statusLabels = {
  pending_clerk_verification: 'Under verification', pending_head_approval: 'Pending Head Approval', submitted: 'Pending Head Approval',
  returned_for_correction: 'Needs correction', approved_head: 'Head approved', authorized: 'Authorized', assigned: 'Assigned',
  ready: 'Ready for issue', partially_issued: 'Partially issued', issued: 'Issued', completed: 'Completed',
  rejected_head: 'Rejected', cancelled: 'Cancelled',
  'Pending Head Approval': 'Pending Head Approval',
  'Rejected by Head': 'Rejected by Head',
  'Pending Property Admin Authorization': 'Pending Property Admin Authorization',
  'Rejected by Property Admin': 'Rejected by Property Admin',
  'Pending Clerk Printing': 'Pending Clerk Printing',
  'Pending Storekeeper Processing': 'Pending Storekeeper Processing',
  'Partially Issued': 'Partially Issued',
  'Fully Issued': 'Fully Issued',
  Completed: 'Completed',
};
const statusStyles = {
  pending_clerk_verification: 'bg-amber-50 text-amber-700 ring-amber-200', pending_head_approval: 'bg-amber-50 text-amber-700 ring-amber-200',
  submitted: 'bg-amber-50 text-amber-700 ring-amber-200', 'Pending Head Approval': 'bg-amber-50 text-amber-700 ring-amber-200',
  returned_for_correction: 'bg-orange-50 text-orange-700 ring-orange-200', approved_head: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'Pending Property Admin Authorization': 'bg-teal-50 text-teal-700 ring-teal-200', authorized: 'bg-teal-50 text-teal-700 ring-teal-200',
  'Pending Clerk Printing': 'bg-sky-50 text-sky-700 ring-sky-200', 'Pending Storekeeper Processing': 'bg-sky-50 text-sky-700 ring-sky-200',
  assigned: 'bg-sky-50 text-sky-700 ring-sky-200', ready: 'bg-sky-50 text-sky-700 ring-sky-200',
  partially_issued: 'bg-blue-50 text-blue-700 ring-blue-200', 'Partially Issued': 'bg-blue-50 text-blue-700 ring-blue-200',
  issued: 'bg-blue-50 text-blue-700 ring-blue-200', 'Fully Issued': 'bg-blue-50 text-blue-700 ring-blue-200',
  completed: 'bg-blue-50 text-blue-700 ring-blue-200', Completed: 'bg-blue-50 text-blue-700 ring-blue-200',
  rejected_head: 'bg-rose-50 text-rose-700 ring-rose-200', 'Rejected by Head': 'bg-rose-50 text-rose-700 ring-rose-200',
  'Rejected by Property Admin': 'bg-rose-50 text-rose-700 ring-rose-200', cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
};
const workflowSteps = ['Pending Head Approval', 'Pending Property Admin Authorization', 'Pending Clerk Printing', 'Pending Storekeeper Processing', 'Partially Issued', 'Fully Issued', 'Completed'];
const legacyProgress = { pending_clerk_verification: 0, pending_head_approval: 0, submitted: 0, approved_head: 1, authorized: 2, assigned: 3, ready: 3, partially_issued: 4, issued: 5, completed: 6 };
const formatDate = (value) => value ? new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)) : 'Not set';
const StatusBadge = ({ status }) => <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${statusStyles[status] || 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{statusLabels[status] || status || 'Unknown'}</span>;
const StatCard = ({ title, value, subtitle, icon: Icon, tone }) => <article className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tone}`}><Icon className="h-5 w-5" /></div><div><p className="text-[11px] font-bold text-slate-600">{title}</p><p className="mt-1 text-2xl font-extrabold text-slate-900">{value}</p><p className="mt-1 text-[10px] text-slate-500">{subtitle}</p></div></article>;

export default function ViewMyRequestsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { user } = useAuth();
  const [requests, setRequests] = useState([]); const [selected, setSelected] = useState(null); const [documents, setDocuments] = useState([]);
  const search = searchParams.get('search') || '';
  const [status, setStatus] = useState('All'); const [fromDate, setFromDate] = useState(''); const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true); const [detailLoading, setDetailLoading] = useState(false); const [notice, setNotice] = useState('');
  const [receiptBusy, setReceiptBusy] = useState(false);
  const loadRequests = useCallback(async () => { setLoading(true); setNotice(''); try { const response = await api.get('/requests/my-requests'); const data = Array.isArray(response.data?.data) ? response.data.data : []; setRequests(data); setSelected((current) => data.find((request) => request._id === current?._id) || null); } catch (error) { setNotice(error.response?.data?.message || 'Unable to load your requests.'); } finally { setLoading(false); } }, []);
  useEffect(() => {
    void loadRequests();
    const refreshInterval = window.setInterval(loadRequests, 60000);
    return () => window.clearInterval(refreshInterval);
  }, [loadRequests]);
  useEffect(() => { if (!selected?._id) { setDocuments([]); return; } setDetailLoading(true); documentService.getDocuments(selected._id, 'MaterialRequest').then(({ data }) => setDocuments(Array.isArray(data) ? data : [])).catch(() => setDocuments([])).finally(() => setDetailLoading(false)); }, [selected]);
  const stats = useMemo(() => ({
    total: requests.length,
    pending: requests.filter((request) => ['pending_clerk_verification', 'pending_head_approval', 'submitted', 'returned_for_correction', 'Pending Head Approval', 'Pending Property Admin Authorization', 'Pending Clerk Printing', 'Pending Storekeeper Processing'].includes(request.status)).length,
    approved: requests.filter((request) => ['approved_head', 'authorized', 'assigned', 'ready', 'partially_issued', 'Partially Issued'].includes(request.status)).length,
    issued: requests.filter((request) => ['issued', 'completed', 'Fully Issued', 'Completed'].includes(request.status)).length,
    attention: requests.filter((request) => ['returned_for_correction', 'rejected_head', 'Rejected by Head', 'Rejected by Property Admin'].includes(request.status)).length,
  }), [requests]);
  const filteredRequests = useMemo(() => requests.filter((request) => { const text = [request.requestId, request.requestCode, request.requestTitle, request.purpose, request.department, request.status, request.printDocument?.documentNumber, request.printDocument?.originalName, request.printDocument?.fileName, ...(request.items || []).flatMap((line) => [line.item?.name, line.item?.code])].filter(Boolean).join(' ').toLowerCase(); const date = new Date(request.requestDate).getTime(); return text.includes(search.toLowerCase()) && (status === 'All' || request.status === status) && (!fromDate || date >= new Date(fromDate).getTime()) && (!toDate || date <= new Date(`${toDate}T23:59:59`).getTime()); }), [requests, search, status, fromDate, toDate]);
  const pageSize = 10; const pageCount = Math.max(1, Math.ceil(filteredRequests.length / pageSize)); const pageRequests = filteredRequests.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => { setPage(1); }, [search, status, fromDate, toDate]);
  const updateSearch = (value) => { const nextParams = new URLSearchParams(searchParams); if (value) nextParams.set('search', value); else nextParams.delete('search'); setSearchParams(nextParams, { replace: true }); };
  const clearFilters = () => { updateSearch(''); setStatus('All'); setFromDate(''); setToDate(''); };
  const selectNav = (label) => { const routes = { Dashboard: '/dashboard', 'New Request': '/requests/create', 'My Requests': '/requests/my-requests', 'Request Tracking': '/dashboard?section=request-tracking', 'Material Returns': '/dashboard?section=material-returns', 'Fixed Asset Returns': '/dashboard?section=fixed-asset-returns', 'Loss Reports': '/dashboard?section=loss-reports', 'My Approvals': '/requests/my-approvals', 'Items Catalog': '/items/catalog' }; if (routes[label]) navigate(routes[label]); };
  const progressIndex = selected ? Math.max(workflowSteps.indexOf(selected.status), legacyProgress[selected.status] ?? -1) : -1;
  const canSubmit = selected && ['draft', 'returned_for_correction'].includes(selected.status);
  const canCancel = selected && ['draft', 'pending_clerk_verification', 'pending_head_approval', 'submitted'].includes(selected.status);
  const runRequestAction = async (action) => {
    if (!selected) return;
    setNotice('');
    try {
      const response = action === 'submit' ? await submitRequest(selected._id) : await cancelRequest(selected._id, 'Cancelled by requester.');
      const updated = response.data?.data;
      setSelected(updated || selected);
      await loadRequests();
    } catch (error) {
      setNotice(error.response?.data?.message || 'The request action could not be completed.');
    }
  };
  const acknowledgeReceipt = async () => {
    if (!selected || !['Fully Issued', 'completed', 'Completed'].includes(selected.status) || selected.receivedAt) return;
    setReceiptBusy(true); setNotice('');
    try {
      const response = await acknowledgeRequestReceipt(selected._id);
      setSelected(response.data?.data || selected);
      await loadRequests();
      setNotice('Material receipt acknowledged successfully.');
    } catch (error) { setNotice(error.response?.data?.message || 'Receipt acknowledgment could not be saved.'); } finally { setReceiptBusy(false); }
  };
  useEffect(() => { document.title = 'My Requests | BDU Smart Store'; }, []);

  return <div className="flex min-h-screen bg-[#f6faf8] text-slate-800"><RequesterSidebar activeLabel="My Requests" onNavigate={selectNav} collapsed={sidebarCollapsed} /><main className="min-w-0 flex-1"><RequesterWorkspaceHeader title="My Requests" activeLabel="My Requests" description="Track each request from submission through issue." onNavigate={selectNav} onToggleSidebar={() => setSidebarCollapsed((collapsed) => !collapsed)} onRefresh={() => void loadRequests()} isRefreshing={loading} />
      <div className="mx-auto max-w-[1240px] space-y-5 p-5 lg:p-8"><section className="flex flex-col justify-between gap-4 rounded-2xl bg-[#164b37] p-6 text-white shadow-lg sm:flex-row sm:items-center"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200">Live request register</p><h2 className="mt-2 text-2xl font-black">Know where every request stands.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-emerald-50/80">Review approvals, corrections, quantities, and fulfilment progress in one accountable view.</p></div><button type="button" onClick={() => navigate('/requests/create')} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#f6c453] px-4 py-3 text-xs font-extrabold text-[#26351b] hover:bg-[#ffd66f]"><Plus className="h-4 w-4" />New material request</button></section>
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><StatCard title="All requests" value={stats.total} subtitle="Your submitted requests" icon={FileText} tone="bg-emerald-100 text-emerald-700" /><StatCard title="In progress" value={stats.pending} subtitle="Awaiting workflow action" icon={Clock3} tone="bg-amber-100 text-amber-700" /><StatCard title="Approved / ready" value={stats.approved} subtitle="Moving to fulfilment" icon={CheckCircle2} tone="bg-sky-100 text-sky-700" /><StatCard title="Issued" value={stats.issued} subtitle="Completed or issued" icon={Package} tone="bg-blue-100 text-blue-700" /></section>
        {notice && <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700"><span>{notice}</span><button type="button" onClick={() => void loadRequests()} className="font-bold underline">Try again</button></div>}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4"><div><h2 className="text-sm font-extrabold text-slate-900">Request register</h2><p className="mt-1 text-[11px] text-slate-500">{filteredRequests.length} of {requests.length} requests shown</p></div><div className="flex flex-wrap gap-2"><label className="relative"><Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => updateSearch(event.target.value)} placeholder="Search request or purpose" className="w-52 rounded-lg border border-slate-200 py-2 pl-8 pr-3 text-xs outline-none focus:border-emerald-500" /></label><select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"><option value="All">All statuses</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className="rounded-lg border border-slate-200 px-2 py-2 text-xs" /><input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className="rounded-lg border border-slate-200 px-2 py-2 text-xs" /><button type="button" onClick={clearFilters} className="rounded-lg px-2 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100">Clear</button></div></div>{loading ? <div className="space-y-2 p-4">{[1, 2, 3].map((item) => <div key={item} className="h-14 animate-pulse rounded-lg bg-slate-100" />)}</div> : filteredRequests.length === 0 ? <div className="p-12 text-center"><FileText className="mx-auto h-8 w-8 text-slate-300" /><p className="mt-3 text-sm font-bold text-slate-700">No requests match these filters.</p><button type="button" onClick={() => navigate('/requests/create')} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white"><Plus className="h-4 w-4" />Create request</button></div> : <><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Request</th><th className="px-4 py-3">Materials</th><th className="px-4 py-3">Requested</th><th className="px-4 py-3">Progress</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr></thead><tbody>{pageRequests.map((request) => <tr key={request._id} className={`border-t border-slate-100 transition hover:bg-emerald-50/40 ${selected?._id === request._id ? 'bg-emerald-50/60' : ''}`}><td className="px-4 py-3"><p className="font-extrabold text-slate-800">{request.requestId || 'Pending ID'}</p><p className="mt-1 text-[10px] text-slate-500">{formatDate(request.requestDate)}</p></td><td className="max-w-[220px] px-4 py-3"><p className="truncate font-semibold text-slate-700">{request.requestTitle || request.purpose || 'Material request'}</p><p className="mt-1 text-[10px] text-slate-500">{request.items?.length || 0} material line{request.items?.length === 1 ? '' : 's'}</p></td><td className="px-4 py-3 font-bold text-slate-700">{request.quantitySummary?.requestedQuantity || 0}</td><td className="px-4 py-3"><div className="h-1.5 w-24 rounded-full bg-slate-200"><div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${Math.max(8, ((workflowSteps.indexOf(request.status) + 1) / workflowSteps.length) * 100)}%` }} /></div></td><td className="px-4 py-3"><StatusBadge status={request.status} /></td><td className="px-4 py-3 text-right"><button type="button" onClick={() => setSelected(request)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-[10px] font-bold text-slate-600 hover:border-emerald-300 hover:text-emerald-700"><Eye className="h-3.5 w-3.5" />Details</button></td></tr>)}</tbody></table></div><Pagination page={page} pageCount={pageCount} total={filteredRequests.length} pageSize={pageSize} onPageChange={setPage} /></>}</section>
        {selected && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">Request detail</p><h2 className="mt-1 text-lg font-extrabold text-slate-900">{selected.requestId}</h2><p className="mt-1 text-xs text-slate-500">{selected.requestTitle || selected.purpose || 'Material request'} · Submitted {formatDate(selected.requestDate)}</p></div><StatusBadge status={selected.status} /></div><div className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_1fr]"><div><h3 className="text-xs font-extrabold text-slate-800">Workflow progress</h3><div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7">{workflowSteps.map((step, index) => <div key={step} className="text-center"><div className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${index <= progressIndex ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400'}`}>{index < progressIndex ? '✓' : index + 1}</div><p className="mt-2 text-[9px] font-semibold text-slate-500">{statusLabels[step]}</p></div>)}</div><div className="mt-6 overflow-x-auto"><table className="w-full text-left text-xs"><thead className="border-b border-slate-100 text-[10px] uppercase text-slate-500"><tr><th className="py-2">Material</th><th className="py-2">Requested</th><th className="py-2">Approved</th><th className="py-2">Issued</th><th className="py-2">Remaining</th></tr></thead><tbody>{(selected.items || []).map((line) => <tr key={line._id} className="border-b border-slate-100"><td className="py-3 font-semibold">{line.item?.name || 'Material'}</td><td className="py-3">{line.requestedQuantity}</td><td className="py-3">{line.approvedQuantity || 0}</td><td className="py-3">{line.issuedQuantity || 0}</td><td className="py-3 font-bold text-emerald-700">{line.remainingQuantity ?? 0}</td></tr>)}</tbody></table></div></div><aside className="rounded-xl border border-slate-200 bg-slate-50 p-4"><h3 className="text-xs font-extrabold text-slate-800">Request record</h3><dl className="mt-3 space-y-3 text-xs"><div className="flex justify-between gap-3"><dt className="text-slate-500">Priority</dt><dd className="font-bold">{selected.priority || 'Medium'}</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-500">Required date</dt><dd className="font-bold">{formatDate(selected.requiredDate)}</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-500">Department</dt><dd className="font-bold">{selected.department || user?.department || 'Not set'}</dd></div></dl><h3 className="mt-6 text-xs font-extrabold text-slate-800">Attached documents</h3>{detailLoading ? <p className="mt-3 text-[11px] text-slate-500">Loading documents...</p> : documents.length ? <div className="mt-3 space-y-2">{documents.map((document) => <a key={document._id} href={document.filePath} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2 text-[11px] font-semibold text-emerald-700 hover:border-emerald-300"><span className="truncate">{document.fileName}</span><ChevronRight className="h-3.5 w-3.5 shrink-0" /></a>)}</div> : <p className="mt-3 text-[11px] text-slate-500">No documents attached.</p>}</aside></div>{selected && ['Fully Issued', 'completed', 'Completed'].includes(selected.status) && !selected.receivedAt && <div className="mt-4 flex justify-end"><button type="button" onClick={() => void acknowledgeReceipt()} disabled={receiptBusy} className="rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">{receiptBusy ? 'Saving receipt...' : 'Acknowledge material receipt'}</button></div>}</section>}
        {selected && (selected.approvalTrail?.length > 0 || selected.rejectionComments) && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">Decision record</p><h2 className="mt-1 text-sm font-extrabold text-slate-900">Approval comments and reasons</h2></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">{selected.approvalTrail?.length || 0} decision{selected.approvalTrail?.length === 1 ? '' : 's'}</span></div><div className="mt-4 space-y-3">{[...(selected.approvalTrail || [])].reverse().map((entry, index) => <article key={`${entry.approvalDate || index}-${entry.action}`} className="rounded-xl border border-slate-100 bg-slate-50 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold text-slate-800">{entry.action === 'reject' ? 'Rejection reason' : entry.action === 'authorize' ? 'Property Admin authorization' : entry.action === 'approve' ? 'Department Head approval' : 'Workflow decision'}</p><span className="text-[10px] text-slate-500">{formatDate(entry.approvalDate)}</span></div><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-600">{entry.comments || 'No comments were provided.'}</p>{entry.newStatus && <p className="mt-2 text-[10px] font-semibold text-slate-500">Status: {statusLabels[entry.newStatus] || entry.newStatus}</p>}</article>)}{selected.rejectionComments && !selected.approvalTrail?.some((entry) => entry.comments === selected.rejectionComments) && <article className="rounded-xl border border-rose-200 bg-rose-50 p-4"><p className="text-xs font-bold text-rose-800">Rejection reason</p><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-rose-700">{selected.rejectionComments}</p></article>}</div></section>}
      </div>
      <RequesterPageFooter />
    </main></div>;
}
