import { Fragment, useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, FileWarning, RefreshCw, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { ROLE_PERMISSIONS } from '../../../shared/rolePermissions.js';

const paymentMethods = [['cash', 'Cash'], ['bank_transfer', 'Bank transfer'], ['institutional_payment', 'Institutional payment'], ['payroll_deduction', 'Payroll deduction'], ['other', 'Other']];
const statusOptions = ['reported', 'store_verified', 'supervisor_verified', 'financial_assessment', 'payment_required', 'payment_verified', 'waived', 'resolved', 'closed'];
const roleLabels = { admin: 'Administrator', property_admin: 'Property Administrator', head: 'Department Head', storekeeper: 'Storekeeper', requester: 'Requester / Employee' };
const statusTones = {
  reported: 'border-amber-200 bg-amber-50 text-amber-800',
  store_verified: 'border-blue-200 bg-blue-50 text-blue-800',
  supervisor_verified: 'border-cyan-200 bg-cyan-50 text-cyan-800',
  financial_assessment: 'border-cyan-200 bg-cyan-50 text-cyan-800',
  payment_required: 'border-orange-200 bg-orange-50 text-orange-800',
  payment_verified: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  waived: 'border-slate-200 bg-slate-100 text-slate-700',
  resolved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  closed: 'border-slate-200 bg-slate-100 text-slate-700',
};
const lossWorkflow = [
  ['Requester reports loss', 'Select issued quantity and explain the circumstances.'],
  ['Storekeeper verifies', 'Check the issue record and confirm at the store.'],
  ['Head reviews', 'Verify the report and department context.'],
  ['Authorized assessment', 'Admin or Property Admin records a policy decision.'],
  ['Proof and closure', 'Payment proof is checked before an authorized close.'],
];

export default function MaterialLossReportsPage({ embedded = false }) {
  const { user } = useAuth();
  const [allReports, setReports] = useState([]);
  const [summary, setSummary] = useState({ total: 0, openCases: 0, awaitingVerification: 0, awaitingFinance: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState('');
  const [selectedLine, setSelectedLine] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('');
  const [location, setLocation] = useState('');
  const [evidenceReference, setEvidenceReference] = useState('');
  const [assessments, setAssessments] = useState({});
  const [payments, setPayments] = useState({});
  const [workflowNotes, setWorkflowNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [expandedReportId, setExpandedReportId] = useState('');
  const role = user?.role;
  const allowedPermissions = ROLE_PERMISSIONS[role] || [];
  const effectivePermissions = Array.isArray(user?.permissions)
    ? user.permissions.filter((permission) => allowedPermissions.includes(permission))
    : allowedPermissions;
  const hasPermission = (permission) => effectivePermissions.includes(permission);
  const canAssessLoss = ['admin', 'property_admin'].includes(role)
    && (hasPermission('asset.manage') || hasPermission('request.authorize'));
  const canPerformAction = (endpoint) => ({
    'store-verification': role === 'storekeeper' && hasPermission('inventory.update'),
    'supervisor-verification': role === 'head' && hasPermission('request.view_department'),
    assessment: canAssessLoss,
    'payment-proof': role === 'requester' && hasPermission('request.view_own'),
    'payment-verification': canAssessLoss,
    close: canAssessLoss,
  })[endpoint] || false;
  const lossActionPermissions = [
    ['request.create', 'Report material loss'],
    ['inventory.update', 'Verify at store'],
    ['request.view_department', 'Verify department cases'],
    ['request.view_own', 'Submit payment proof'],
  ].filter(([permission]) => hasPermission(permission));
  if (canAssessLoss) lossActionPermissions.push(['asset.manage or request.authorize', 'Assess, verify payment, and close']);
  const isRequester = role === 'requester';
  const roleStep = isRequester ? 0 : role === 'storekeeper' ? 1 : role === 'head' ? 2 : 3;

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

  const refreshReports = useCallback(async (requestedPage = 1) => {
    setRefreshing(true);
    setError('');
    try {
      const { data } = await api.get('/loss-reports', { params: {
        page: requestedPage,
        limit: pagination.limit,
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: searchQuery.trim() || undefined,
      } });
      setReports(data?.data || []);
      setSummary(data?.summary || { total: 0, openCases: 0, awaitingVerification: 0, awaitingFinance: 0 });
      setPagination(data?.pagination || { page: requestedPage, limit: 10, total: 0, pages: 0 });
    } catch (refreshError) {
      setError(refreshError.response?.data?.message || 'Unable to refresh loss reports.');
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, [pagination.limit, searchQuery, statusFilter]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => { if (active) void refreshReports(1); }, searchQuery ? 250 : 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [refreshReports, searchQuery]);

  useEffect(() => {
    if (!isRequester) return undefined;
    const timer = window.setTimeout(() => void refreshIssuedRequests(), 0);
    return () => window.clearTimeout(timer);
  }, [isRequester, refreshIssuedRequests]);

  const eligibleLines = requests.flatMap((request) => (request.items || []).map((line) => ({ request, line })))
    .filter(({ request, line }) => ['issued', 'transaction_recorded', 'completed'].includes(request.status)
      && line.item?.materialType === 'consumable'
      && Number(line.issuedQuantity || 0) > Number(line.returnedQuantity || 0) + Number(line.returnReservedQuantity || 0) + Number(line.lostQuantity || 0) + Number(line.lossReservedQuantity || 0));
  const selected = eligibleLines.find(({ request, line }) => selectedLine === `${request._id}:${line._id}`);
  const remaining = selected ? selected.line.issuedQuantity - Number(selected.line.returnedQuantity || 0) - Number(selected.line.returnReservedQuantity || 0) - Number(selected.line.lostQuantity || 0) - Number(selected.line.lossReservedQuantity || 0) : 0;
  const reports = allReports;
  const pageCount = Math.max(pagination.pages, 1);
  const currentPage = Math.min(pagination.page, pageCount);
  const pageNumbers = [...new Set([1, currentPage - 1, currentPage, currentPage + 1, pageCount].filter((pageNumber) => pageNumber >= 1 && pageNumber <= pageCount))].sort((left, right) => left - right);
  const firstRecord = pagination.total ? (currentPage - 1) * pagination.limit + 1 : 0;
  const lastRecord = Math.min(currentPage * pagination.limit, pagination.total);

  const submitReport = async (event) => {
    event.preventDefault();
    if (!selected) return setError('Select a consumable material from an issued request.');
    setBusyId('submit');
    setError('');
    setNotice('');
    try {
      const { data } = await api.post('/loss-reports', { requestId: selected.request._id, requestItemId: selected.line._id, quantity: Number(quantity), reason, location, evidenceReference });
      setReports((current) => [data.data, ...current]);
      setNotice(`${data.data.lossNumber} submitted for store and supervisor verification.`);
      setSelectedLine('');
      setQuantity('1');
      setReason('');
      setLocation('');
      setEvidenceReference('');
      await refreshIssuedRequests();
      await refreshReports(1);
    } catch (submitError) { setError(submitError.response?.data?.message || 'Unable to submit the loss report.'); }
    finally { setBusyId(''); }
  };

  const act = async (report, endpoint, body = {}) => {
    if (!canPerformAction(endpoint)) {
      setError('Your active role does not have permission to perform this action.');
      return;
    }
    const comments = workflowNotes[report._id]?.trim() || '';
    if (['store-verification', 'supervisor-verification', 'payment-verification', 'close'].includes(endpoint) && comments.length < 5) {
      setError('Add a verification note of at least 5 characters before continuing.');
      return;
    }
    setBusyId(report._id);
    setError('');
    setNotice('');
    try {
      const { data } = await api.patch(`/loss-reports/${report._id}/${endpoint}`, body);
      setReports((current) => current.map((entry) => entry._id === report._id ? data.data : entry));
      setWorkflowNotes((current) => ({ ...current, [report._id]: '' }));
      setNotice(data.message || `${report.lossNumber} updated.`);
      await refreshReports(pagination.page);
    } catch (actionError) {
      setError(actionError.response?.data?.message || 'The loss report action could not be saved.');
      await refreshReports().catch(() => {});
    } finally { setBusyId(''); }
  };

  const updateAssessment = (id, field, value) => setAssessments((current) => ({ ...current, [id]: { decision: 'payment_required', assessmentAmount: '', assessmentReason: '', ...current[id], [field]: value } }));
  const updatePayment = (id, field, value) => setPayments((current) => ({ ...current, [id]: { paymentMethod: 'cash', paymentReference: '', paymentEvidenceReference: '', ...current[id], [field]: value } }));
  const updateWorkflowNote = (id, value) => setWorkflowNotes((current) => ({ ...current, [id]: value }));

  const Container = embedded ? 'section' : 'main';
  return <Container className={`${embedded ? 'min-h-full' : 'min-h-screen'} bg-slate-50 text-slate-800`}>
    {!embedded && <header className="border-b border-slate-200 bg-white px-5 py-4 lg:px-8"><div className="mx-auto flex max-w-6xl items-center justify-between gap-4"><div><p className="text-[10px] font-bold uppercase text-rose-700">Material lifecycle · accountability</p><h1 className="mt-1 text-xl font-extrabold text-slate-900">Material loss reports</h1><p className="mt-1 text-xs text-slate-500">Loss is tracked separately from return. Stock is not adjusted; payment requires verified proof.</p></div><Link to="/dashboard" className="inline-flex shrink-0 items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-50"><ArrowLeft className="h-4 w-4" />Dashboard</Link></div></header>}
    <div className={`mx-auto ${embedded ? 'max-w-none space-y-2 p-2 lg:p-3' : 'max-w-6xl space-y-4 p-5 lg:px-8'}`}>
      <section aria-label="Active role and loss-report permissions" className={`flex flex-wrap items-center gap-2 rounded-lg border border-blue-100 bg-blue-50/60 ${embedded ? 'px-2 py-2' : 'px-4 py-3'}`}>
        <span className="text-xs font-bold text-slate-700">Active role: <span className="text-blue-800">{roleLabels[role] || role || 'Unknown'}</span></span>
        <span className="hidden text-slate-400 sm:inline" aria-hidden="true">|</span>
        {lossActionPermissions.length ? lossActionPermissions.map(([, label]) => <span key={label} className="rounded-full border border-blue-100 bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-700">{label}</span>) : <span className="text-xs font-semibold text-rose-700">No loss-report actions are enabled for this account.</span>}
      </section>
      <section className="grid grid-cols-3 gap-2" aria-label="Loss report summary">
        {[['Open cases', summary.openCases], ['Awaiting verification', summary.awaitingVerification], ['Awaiting finance', summary.awaitingFinance]].map(([label, value]) => <div key={label} className={`flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white ${embedded ? 'px-2 py-1.5' : 'px-4 py-3'}`}><p className="text-[9px] font-bold uppercase text-slate-500 sm:text-[10px]">{label}</p><p className="text-lg font-extrabold text-slate-900">{value}</p></div>)}
      </section>
      <div className={`flex flex-wrap items-end gap-2 rounded-lg border border-slate-200 bg-white ${embedded ? 'p-1.5' : 'p-3'}`}>
        <label className="min-w-[200px] flex-1 text-[10px] font-bold text-slate-600">Search cases<span className="relative mt-1 block"><Search className="absolute left-3 top-2 h-4 w-4 text-slate-400" /><input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Report, requester, material, department" className={`${embedded ? 'h-8' : 'h-9'} w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs font-normal outline-none focus:border-emerald-600`} /></span></label>
        <label className="min-w-[150px] text-[10px] font-bold text-slate-600">Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={`${embedded ? 'h-8' : 'h-9'} mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal`}><option value="all">All statuses</option>{statusOptions.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></label>
        <button type="button" onClick={() => void refreshReports(pagination.page)} disabled={refreshing} className={`inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 ${embedded ? 'h-8' : 'h-9'}`}><RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />Refresh</button>
        {(searchQuery || statusFilter !== 'all') && <button type="button" onClick={() => { setSearchQuery(''); setStatusFilter('all'); }} className={`rounded-md px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 ${embedded ? 'h-8' : 'h-9'}`}>Clear filters</button>}
      </div>
      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"><span>{error}</span><button type="button" onClick={() => void refreshReports(pagination.page)} disabled={refreshing} className="rounded border border-red-200 bg-white px-3 py-1.5 font-bold hover:bg-red-100 disabled:opacity-50">{refreshing ? 'Retrying...' : 'Retry'}</button></div>}
      {notice && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{notice}</p>}
      <section className={`rounded-lg border border-slate-200 bg-white ${embedded ? 'p-2.5' : 'p-4'}`} aria-label="Material loss workflow"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wide text-rose-700">Accountability workflow</p><h2 className="mt-1 text-sm font-extrabold text-slate-900">Reported loss to authorized resolution</h2><p className="mt-1 text-[10px] text-slate-500">Lost quantities are finalized only after the required reviews; stock is not silently adjusted.</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold text-blue-800">Your role: {lossWorkflow[roleStep][0]}</span></div><ol className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">{lossWorkflow.map(([title, description], index) => <li key={title} className={`rounded-md border p-2.5 ${index === roleStep ? 'border-blue-300 bg-blue-50' : 'border-slate-100 bg-slate-50'}`}><p className={`text-[10px] font-bold ${index === roleStep ? 'text-blue-900' : 'text-slate-700'}`}>{index + 1}. {title}</p><p className={`mt-1 text-[9px] leading-4 text-slate-500 ${embedded ? 'hidden' : 'block'}`}>{description}</p></li>)}</ol></section>
      {isRequester && <section className={`mx-auto w-full rounded-lg border border-slate-200 bg-white ${embedded ? 'max-w-4xl p-2' : 'p-4'}`}>
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><FileWarning className="h-4 w-4 text-rose-700" /><h2 className="text-sm font-bold">Report a missing material</h2></div><button type="button" onClick={() => void refreshIssuedRequests()} disabled={requestsLoading} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-[10px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${requestsLoading ? 'animate-spin' : ''}`} />Refresh issued items</button></div>
        <form onSubmit={submitReport} className={`material-loss-form ${embedded ? 'mt-2 gap-1.5' : 'mt-4 gap-3'} grid md:grid-cols-2`}>
          <label className="text-xs font-semibold text-slate-700 md:col-span-2">Original issued material<select required value={selectedLine} onChange={(event) => setSelectedLine(event.target.value)} disabled={requestsLoading || !!requestsError || eligibleLines.length === 0} className={`mt-1 block w-full rounded border border-slate-200 bg-white px-3 font-normal disabled:cursor-not-allowed disabled:bg-slate-50 ${embedded ? 'h-9' : 'h-10'}`}><option value="">{requestsLoading ? 'Checking issued items...' : requestsError ? 'Issued items could not be loaded' : eligibleLines.length ? 'Select request and material' : 'No eligible issued material'}</option>{eligibleLines.map(({ request, line }) => <option key={line._id} value={`${request._id}:${line._id}`}>{request.requestCode} - {line.item?.name} - Remaining {line.issuedQuantity - Number(line.returnedQuantity || 0) - Number(line.returnReservedQuantity || 0) - Number(line.lostQuantity || 0) - Number(line.lossReservedQuantity || 0)}</option>)}</select></label>
          <fieldset disabled={!selected || requestsLoading || !!requestsError || busyId === 'submit'} className="contents">
            <label className="text-xs font-semibold text-slate-700">Quantity<input required type="number" min="1" max={remaining} value={quantity} onChange={(event) => setQuantity(event.target.value)} className={`mt-1 block w-full rounded border border-slate-200 px-3 font-normal disabled:bg-slate-50 ${embedded ? 'h-9' : 'h-10'}`} /></label>
            <label className="text-xs font-semibold text-slate-700">Location last seen<input value={location} onChange={(event) => setLocation(event.target.value)} maxLength={300} className={`mt-1 block w-full rounded border border-slate-200 px-3 font-normal disabled:bg-slate-50 ${embedded ? 'h-9' : 'h-10'}`} /></label>
            <label className="text-xs font-semibold text-slate-700 md:col-span-2">Explanation of loss<textarea required value={reason} onChange={(event) => setReason(event.target.value)} maxLength={1500} rows={embedded ? '2' : '3'} className={`mt-1 block w-full rounded border border-slate-200 font-normal disabled:bg-slate-50 ${embedded ? 'p-1.5' : 'p-3'}`} /></label>
            <label className="text-xs font-semibold text-slate-700 md:col-span-2">Police/security or supporting document reference<input value={evidenceReference} onChange={(event) => setEvidenceReference(event.target.value)} maxLength={300} className={`mt-1 block w-full rounded border border-slate-200 px-3 font-normal disabled:bg-slate-50 ${embedded ? 'h-9' : 'h-10'}`} /></label>
          </fieldset>
          <div className="material-workflow-actions flex flex-wrap items-center justify-between gap-2 md:col-span-2"><p className="text-[10px] text-slate-500">An authorized administrator decides whether recovery applies; the system does not infer liability.</p><button type="submit" disabled={busyId === 'submit' || !selected || requestsLoading || !!requestsError} className="rounded bg-rose-700 px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">{busyId === 'submit' ? 'Submitting...' : 'Submit loss report'}</button></div>
        </form>
        {requestsLoading ? <p role="status" className="mt-3 rounded bg-blue-50 p-3 text-xs text-blue-800">Checking your issued materials...</p> : requestsError ? <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><span>{requestsError}</span><button type="button" onClick={() => void refreshIssuedRequests()} className="rounded border border-rose-200 bg-white px-3 py-1.5 font-bold hover:bg-rose-100">Retry</button></div> : eligibleLines.length === 0 && <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 bg-slate-50 p-3"><div><p className="text-xs font-bold text-slate-800">No eligible issued items to report yet</p><p className="mt-1 text-[10px] leading-4 text-slate-600">A loss report requires an issued consumable with quantity remaining after prior returns and reports.</p></div><Link to="/requests/my-requests" className="shrink-0 rounded-md border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-700 hover:bg-slate-100">Review my requests</Link></div>}
      </section>}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><h2 className="text-sm font-bold">{isRequester ? 'My loss reports' : 'Loss investigation queue'}</h2><span className="text-xs text-slate-500">{pagination.total} cases</span></div>
        {loading ? <p className="p-8 text-center text-xs text-slate-500">Loading loss reports...</p> : reports.length === 0 ? <div className="p-8 text-center"><span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-700"><FileWarning className="h-5 w-5" /></span><p className="mt-3 text-sm font-bold text-slate-800">{searchQuery || statusFilter !== 'all' ? 'No cases match these filters' : 'No material loss reports in this queue'}</p><p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">{searchQuery || statusFilter !== 'all' ? 'Try another search or clear the filters to see all cases.' : isRequester ? 'If issued consumable material is missing, report the quantity above. It will be reviewed before any loss is finalized.' : role === 'head' ? `No store-verified loss reports are awaiting ${user?.department || 'your department'} review.` : role === 'storekeeper' ? 'New requester reports will appear here for issue-record verification.' : 'Cases move here after Storekeeper and department verification.'}</p>{(searchQuery || statusFilter !== 'all') && <button type="button" onClick={() => { setSearchQuery(''); setStatusFilter('all'); }} className="mt-3 rounded-md border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-700 hover:bg-slate-50">Clear filters</button>}</div> : <div className="overflow-x-auto"><table className="w-full min-w-[1100px] text-left text-xs"><thead className="bg-slate-50 text-slate-600"><tr>{['Loss report', 'Issue request', 'Requester', 'Material', 'Qty', 'Status', 'Recovery', 'Action'].map((label) => <th key={label} className="px-3 py-3 font-semibold">{label}</th>)}</tr></thead><tbody>{reports.map((report) => <Fragment key={report._id}><tr className="border-t border-slate-100"><td className="px-3 py-3 font-semibold"><button type="button" aria-expanded={expandedReportId === report._id} onClick={() => setExpandedReportId((current) => current === report._id ? '' : report._id)} className="inline-flex items-center gap-1 text-left text-emerald-800 hover:text-emerald-950">{report.lossNumber}<ChevronDown className={`h-3.5 w-3.5 transition-transform ${expandedReportId === report._id ? 'rotate-180' : ''}`} /></button><span className="mt-1 block text-[10px] font-normal text-slate-500">{new Date(report.createdAt).toLocaleDateString()}</span></td><td className="px-3 py-3">{report.request?.requestCode || '-'}</td><td className="px-3 py-3">{report.requester?.name || 'Requester'}<span className="mt-1 block text-[10px] text-slate-500">{report.department}</span></td><td className="px-3 py-3">{report.item?.name || 'Material'}<span className="mt-1 block text-[10px] text-slate-500">{report.item?.code || '-'}</span></td><td className="px-3 py-3">{report.quantity} / {report.issuedQuantity}</td><td className="px-3 py-3"><span className={`rounded border px-2 py-1 text-[10px] font-bold ${statusTones[report.status] || 'border-slate-200 bg-slate-50 text-slate-700'}`}>{report.status.replaceAll('_', ' ')}</span></td><td className="px-3 py-3">{report.assessmentAmount == null ? 'Not assessed' : `${report.assessmentAmount} ETB`}<span className="mt-1 block text-[10px] text-slate-500">{report.paymentReference || 'No payment reference'}</span></td><td className="max-w-72 px-3 py-3">
          {role === 'storekeeper' && report.status === 'reported' && <div className="space-y-1"><textarea rows="2" maxLength="1500" value={workflowNotes[report._id] || ''} onChange={(event) => updateWorkflowNote(report._id, event.target.value)} placeholder="Store verification note" className="w-full rounded border border-slate-200 p-2 text-[10px]" /><button type="button" disabled={busyId === report._id || (workflowNotes[report._id] || '').trim().length < 5} onClick={() => act(report, 'store-verification', { comments: workflowNotes[report._id] })} className="rounded bg-emerald-700 px-2 py-1.5 text-[10px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Verify at store</button></div>}
          {role === 'head' && report.status === 'store_verified' && <div className="space-y-1"><textarea rows="2" maxLength="1500" value={workflowNotes[report._id] || ''} onChange={(event) => updateWorkflowNote(report._id, event.target.value)} placeholder="Department review note" className="w-full rounded border border-slate-200 p-2 text-[10px]" /><button type="button" disabled={busyId === report._id || (workflowNotes[report._id] || '').trim().length < 5} onClick={() => act(report, 'supervisor-verification', { comments: workflowNotes[report._id] })} className="rounded bg-blue-700 px-2 py-1.5 text-[10px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Verify as supervisor</button></div>}
          {['admin', 'property_admin'].includes(role) && report.status === 'supervisor_verified' && <div className="space-y-1"><select value={assessments[report._id]?.decision || 'payment_required'} onChange={(event) => updateAssessment(report._id, 'decision', event.target.value)} className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[10px]"><option value="payment_required">Payment required</option><option value="waived">Waive recovery</option></select>{(assessments[report._id]?.decision || 'payment_required') === 'payment_required' && <input type="number" min="0.01" step="0.01" placeholder="Assessed amount" value={assessments[report._id]?.assessmentAmount || ''} onChange={(event) => updateAssessment(report._id, 'assessmentAmount', event.target.value)} className="w-full rounded border border-slate-200 px-2 py-1 text-[10px]" />}<input placeholder="Policy reason" value={assessments[report._id]?.assessmentReason || ''} onChange={(event) => updateAssessment(report._id, 'assessmentReason', event.target.value)} className="w-full rounded border border-slate-200 px-2 py-1 text-[10px]" /><button type="button" disabled={busyId === report._id || (assessments[report._id]?.assessmentReason || '').trim().length < 5 || ((assessments[report._id]?.decision || 'payment_required') === 'payment_required' && !(Number(assessments[report._id]?.assessmentAmount) > 0))} onClick={() => act(report, 'assessment', assessments[report._id] || { decision: 'payment_required' })} className="rounded bg-slate-800 px-2 py-1.5 text-[10px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Record assessment</button></div>}
          {isRequester && report.requester?._id === user?._id && report.status === 'payment_required' && <div className="space-y-1"><select value={payments[report._id]?.paymentMethod || 'cash'} onChange={(event) => updatePayment(report._id, 'paymentMethod', event.target.value)} className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[10px]">{paymentMethods.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><input placeholder="Payment reference" value={payments[report._id]?.paymentReference || ''} onChange={(event) => updatePayment(report._id, 'paymentReference', event.target.value)} className="w-full rounded border border-slate-200 px-2 py-1 text-[10px]" /><input placeholder="Receipt/evidence reference" value={payments[report._id]?.paymentEvidenceReference || ''} onChange={(event) => updatePayment(report._id, 'paymentEvidenceReference', event.target.value)} className="w-full rounded border border-slate-200 px-2 py-1 text-[10px]" /><button type="button" disabled={busyId === report._id || !(payments[report._id]?.paymentReference || '').trim() || !(payments[report._id]?.paymentEvidenceReference || '').trim()} onClick={() => act(report, 'payment-proof', payments[report._id] || {})} className="rounded bg-amber-700 px-2 py-1.5 text-[10px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Submit proof</button></div>}
          {['admin', 'property_admin'].includes(role) && report.status === 'payment_required' && report.paymentReference && report.paymentEvidenceReference && <div className="space-y-1"><textarea rows="2" maxLength="1000" value={workflowNotes[report._id] || ''} onChange={(event) => updateWorkflowNote(report._id, event.target.value)} placeholder="Payment verification note" className="w-full rounded border border-slate-200 p-2 text-[10px]" /><button type="button" disabled={busyId === report._id || (workflowNotes[report._id] || '').trim().length < 5} onClick={() => act(report, 'payment-verification', { comments: workflowNotes[report._id] })} className="rounded bg-blue-700 px-2 py-1.5 text-[10px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Verify payment</button></div>}
          {['admin', 'property_admin'].includes(role) && ['payment_verified', 'waived'].includes(report.status) && <div className="space-y-1"><textarea rows="2" maxLength="1000" value={workflowNotes[report._id] || ''} onChange={(event) => updateWorkflowNote(report._id, event.target.value)} placeholder="Closure note" className="w-full rounded border border-slate-200 p-2 text-[10px]" /><button type="button" disabled={busyId === report._id || (workflowNotes[report._id] || '').trim().length < 5} onClick={() => act(report, 'close', { comments: workflowNotes[report._id] })} className="rounded bg-slate-800 px-2 py-1.5 text-[10px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Close case</button></div>}
          </td></tr>{expandedReportId === report._id && <tr className="border-t border-slate-100 bg-slate-50/80"><td colSpan="8" className="px-4 py-4"><div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]"><div className="space-y-3"><div><p className="text-[10px] font-bold uppercase text-slate-500">Reported reason</p><p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-800">{report.reason || 'No reason recorded.'}</p></div><div className="grid gap-3 sm:grid-cols-2"><div><p className="text-[10px] font-bold uppercase text-slate-500">Last seen</p><p className="mt-1 text-xs text-slate-700">{report.location || 'Not provided'}</p></div><div><p className="text-[10px] font-bold uppercase text-slate-500">Evidence reference</p><p className="mt-1 break-words text-xs text-slate-700">{report.evidenceReference || 'Not provided'}</p></div></div>{report.assessmentReason && <div><p className="text-[10px] font-bold uppercase text-slate-500">Assessment note</p><p className="mt-1 text-xs text-slate-700">{report.assessmentReason}</p></div>}</div><div><p className="text-[10px] font-bold uppercase text-slate-500">Case history</p><ol className="mt-2 space-y-2">{(report.auditHistory || []).map((entry, index) => <li key={`${entry.action}-${entry.occurredAt || index}`} className="border-l-2 border-emerald-300 pl-3"><p className="text-xs font-semibold text-slate-800">{String(entry.action || 'updated').replaceAll('_', ' ')} <span className="font-normal text-slate-500">by {entry.performedBy?.name || entry.performedRole || 'staff'}</span></p><p className="mt-0.5 text-[10px] text-slate-500">{entry.occurredAt ? new Date(entry.occurredAt).toLocaleString() : 'Time not recorded'}{entry.comments ? ` · ${entry.comments}` : ''}</p></li>)}</ol></div></div></td></tr>}</Fragment>)}</tbody></table></div>}
        {pagination.total > 0 && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs"><span className="text-slate-500">Showing {firstRecord}-{lastRecord} of {pagination.total} cases</span><div className="flex flex-wrap items-center gap-2"><label className="flex items-center gap-2 font-semibold text-slate-600">Rows<select value={pagination.limit} onChange={(event) => setPagination((current) => ({ ...current, page: 1, limit: Number(event.target.value) }))} className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs"><option value="10">10</option><option value="25">25</option><option value="50">50</option></select></label><button type="button" onClick={() => void refreshReports(1)} disabled={refreshing || currentPage <= 1} aria-label="First loss reports page" className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><ChevronsLeft className="h-4 w-4" /></button><button type="button" onClick={() => void refreshReports(currentPage - 1)} disabled={refreshing || currentPage <= 1} aria-label="Previous loss reports page" className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>{pageNumbers.map((pageNumber, index) => <span key={pageNumber} className="inline-flex items-center gap-1">{index > 0 && pageNumber - pageNumbers[index - 1] > 1 && <span className="px-1 text-slate-400" aria-hidden="true">...</span>}<button type="button" onClick={() => void refreshReports(pageNumber)} disabled={refreshing} aria-current={currentPage === pageNumber ? 'page' : undefined} className={`min-w-8 rounded-md px-2.5 py-1.5 font-bold ${currentPage === pageNumber ? 'bg-blue-700 text-white' : 'border border-slate-200 text-slate-700 hover:bg-slate-50'}`}>{pageNumber}</button></span>)}<button type="button" onClick={() => void refreshReports(currentPage + 1)} disabled={refreshing || currentPage >= pageCount} aria-label="Next loss reports page" className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button><button type="button" onClick={() => void refreshReports(pageCount)} disabled={refreshing || currentPage >= pageCount} aria-label="Last loss reports page" className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><ChevronsRight className="h-4 w-4" /></button><span className="ml-1 text-[10px] font-semibold text-slate-500">Page {currentPage} of {pageCount}</span></div></div>}
      </section>
    </div>
  </Container>;
}