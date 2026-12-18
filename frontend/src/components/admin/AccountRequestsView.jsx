import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Search, X } from 'lucide-react';
import api from '../../services/api';
import { DEPARTMENTS, normalizeDepartment } from '../../utils/constants';
import { normalizeEthiopianPhone, validateEthiopianPhone } from '../../../../shared/ethiopianPhone.js';

const normalizeActivationDepartment = (value) => {
  const submittedDepartment = String(value || '').trim();
  const simplifiedDepartment = submittedDepartment
    .replace(/^(?:department|dept\.?|college|faculty)\s+(?:of\s+)?/i, '')
    .replace(/\s+(?:department|dept\.?)$/i, '');

  return normalizeDepartment(submittedDepartment) || normalizeDepartment(simplifiedDepartment);
};

const statusStyles = {
  Open: 'bg-amber-100 text-amber-800',
  'In Progress': 'bg-blue-100 text-blue-800',
  Resolved: 'bg-emerald-100 text-emerald-800',
};

export default function AccountRequestsView({ onNavigate = () => {} }) {
  const [requests, setRequests] = useState([]);
  const [queueType, setQueueType] = useState('accounts');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('error');
  const [updatingId, setUpdatingId] = useState('');
  const [activationRequest, setActivationRequest] = useState(null);
  const [activationPassword, setActivationPassword] = useState('');
  const [activationEmployeeId, setActivationEmployeeId] = useState('');
  const [activationPhone, setActivationPhone] = useState('');
  const [activationDepartment, setActivationDepartment] = useState('');
  const [activationError, setActivationError] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/support');
      const payload = response.data && typeof response.data === 'object' ? response.data : {};
      setRequests(Array.isArray(payload.data) ? payload.data : []);
      setNotice('');
      return true;
    } catch (error) {
      setNotice(error.response?.data?.message || error.response?.data?.error || 'Unable to load account requests.');
      setNoticeType('error');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const openActivation = (request) => {
    setActivationRequest(request);
    setActivationPassword('');
    setActivationEmployeeId(request.employeeId || '');
    setActivationPhone(request.phone || '');
    setActivationDepartment(normalizeActivationDepartment(request.department));
    setActivationError('');
    setNotice('');
  };

  const activateAccount = async (event) => {
    event.preventDefault();
    const phoneError = validateEthiopianPhone(activationPhone, { required: true });
    if (phoneError) {
      setActivationError(phoneError);
      return;
    }
    setActivationError('');
    setUpdatingId(activationRequest._id);
    try {
      const response = await api.post(`/support/${activationRequest._id}/activate`, { password: activationPassword, employeeId: activationEmployeeId, phone: normalizeEthiopianPhone(activationPhone), department: activationDepartment });
      setActivationRequest(null);
      setActivationPassword('');
      setActivationPhone('');
      if (await loadRequests()) {
        setNotice(response.data.message);
        setNoticeType('success');
      }
    } catch (error) {
      setActivationError(error.response?.data?.message || error.response?.data?.error || 'The account could not be activated.');
    } finally {
      setUpdatingId('');
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadRequests(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadRequests]);

  const updateStatus = async (requestId, status) => {
    setUpdatingId(requestId);
    setNotice('');
    try {
      await api.patch(`/support/${requestId}/status`, { status });
      if (await loadRequests()) {
        setNotice(`Request status updated to ${status}.`);
        setNoticeType('success');
      }
    } catch (error) {
      setNotice(error.response?.data?.message || 'The request status could not be updated.');
      setNoticeType('error');
    } finally {
      setUpdatingId('');
    }
  };

  const isSourcingRequest = (request) => request.source === 'Contact' && request.subject?.startsWith('Material sourcing request:');
  const queueRequests = requests.filter((request) => queueType === 'accounts' ? request.source === 'Login' : isSourcingRequest(request));
  const filteredRequests = queueRequests.filter((request) => {
    if (statusFilter !== 'All' && request.status !== statusFilter) return false;
    const text = `${request.name} ${request.email} ${request.employeeId} ${request.department} ${request.requestedRole} ${request.subject} ${request.message}`.toLowerCase();
    return text.includes(query.toLowerCase());
  });
  const pageCount = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visibleRequests = filteredRequests.slice((safePage - 1) * pageSize, safePage * pageSize);

  const requestCounts = requests.reduce((counts, request) => {
    if (request.source === 'Login') counts[request.status] = (counts[request.status] || 0) + 1;
    return counts;
  }, { Open: 0, 'In Progress': 0, Resolved: 0 });
  const sourcingCounts = requests.reduce((counts, request) => {
    if (isSourcingRequest(request)) counts[request.status] = (counts[request.status] || 0) + 1;
    return counts;
  }, { Open: 0, 'In Progress': 0, Resolved: 0 });
  const visibleCounts = queueType === 'accounts' ? requestCounts : sourcingCounts;

  return (
    <div className="flex min-h-[calc(100vh-88px)] flex-col gap-6 bg-[linear-gradient(135deg,#f7fbff_0%,#eef7ff_55%,#f7faf9_100%)] p-6 pb-24 lg:p-10 lg:pb-24">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">System Administration</p>
        <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">{queueType === 'accounts' ? 'Account Requests' : 'Material Sourcing Requests'}</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">{queueType === 'accounts' ? 'Review employee access requests submitted from the BDU Smart Store login page and track each decision.' : 'Triage materials that requesters could not find in the catalog, then add approved items to the live catalog.'}</p>
      </div>
      <div className="flex w-fit gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm" role="tablist" aria-label="Request queue type">
        {[['accounts', 'Account access'], ['sourcing', 'Material sourcing']].map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={queueType === value} onClick={() => { setQueueType(value); setStatusFilter('All'); setPage(1); }} className={`rounded-lg px-3 py-2 text-xs font-bold ${queueType === value ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>{label}{value === 'sourcing' && requests.filter(isSourcingRequest).length > 0 && <span className={`ml-2 rounded-full px-1.5 py-0.5 text-[9px] ${queueType === value ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900'}`}>{requests.filter((request) => isSourcingRequest(request) && request.status !== 'Resolved').length}</span>}</button>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {['Open', 'In Progress', 'Resolved'].map((status) => <button key={status} type="button" onClick={() => { setStatusFilter(status); setPage(1); }} className={`rounded-xl border p-4 text-left shadow-sm transition ${statusFilter === status ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-white hover:border-blue-200'}`}><span className="text-xs font-bold text-slate-500">{status}</span><strong className="mt-1 block text-2xl text-slate-900">{visibleCounts[status]}</strong></button>)}
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={queueType === 'accounts' ? 'Search name, ID, department or role' : 'Search requester, material, department or purpose'} className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-400" />
        </div>
        <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700"><option value="All">All statuses</option><option>Open</option><option>In Progress</option><option>Resolved</option></select>
        <button type="button" onClick={() => void loadRequests()} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50">Refresh</button>
      </div>
      {notice && <div role={noticeType === 'success' ? 'status' : 'alert'} className={`rounded-xl border px-4 py-3 text-sm font-semibold ${noticeType === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>{notice}</div>}
      {loading ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading {queueType === 'accounts' ? 'account' : 'material sourcing'} requests...</div> : visibleRequests.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">{query || statusFilter !== 'All' ? 'No requests match these filters.' : queueType === 'accounts' ? 'No account requests found.' : 'No material sourcing requests are waiting for review.'}</div> : (
        <div className="max-h-[calc(100vh-330px)] min-h-[360px] overflow-auto overscroll-contain rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-[1040px] w-full border-collapse text-left text-xs">
            <caption className="sr-only">{queueType === 'accounts' ? 'Account activation requests' : 'Material sourcing requests'}</caption>
            <thead className="sticky top-0 z-10 bg-[#f4f8fc] text-[10px] uppercase tracking-[0.12em] text-slate-500">
              <tr>
                <th className="border-b border-slate-200 px-5 py-3 font-extrabold">{queueType === 'accounts' ? 'Applicant' : 'Material request'}</th>
                <th className="border-b border-slate-200 px-4 py-3 font-extrabold">Contact</th>
                <th className="border-b border-slate-200 px-4 py-3 font-extrabold">{queueType === 'accounts' ? 'Department / role' : 'Department / quantity'}</th>
                <th className="border-b border-slate-200 px-4 py-3 font-extrabold">Submitted</th>
                <th className="border-b border-slate-200 px-4 py-3 font-extrabold">Status</th>
                <th className="border-b border-slate-200 px-5 py-3 text-right font-extrabold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRequests.map((request) => (
                <tr key={request._id} className="align-top transition hover:bg-blue-50/40">
                  <td className="px-5 py-4">
                    <p className="font-extrabold text-slate-900">{queueType === 'accounts' ? request.name : request.subject?.replace('Material sourcing request:', '').trim()}</p>
                    <p className="mt-1 max-w-[360px] whitespace-pre-line text-[11px] text-slate-500">{queueType === 'accounts' ? `ID: ${request.employeeId || 'Not provided'}` : request.message}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="max-w-[220px] truncate font-semibold text-slate-700" title={request.email}>{request.email}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{request.phone || 'No phone provided'}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-semibold text-slate-700">{request.department || 'Not provided'}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{queueType === 'accounts' ? request.requestedRole || 'Role not provided' : request.priority === 'Urgent' ? 'Urgent sourcing request' : 'Standard sourcing request'}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-slate-600">{new Date(request.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold ${statusStyles[request.status] || statusStyles.Open}`}>{request.status}</span></td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {queueType === 'accounts' ? <><button type="button" disabled={updatingId === request._id || request.status !== 'Open'} onClick={() => void updateStatus(request._id, 'In Progress')} className="rounded-lg border border-blue-200 px-2.5 py-2 text-[10px] font-bold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40">Start</button><button type="button" disabled={updatingId === request._id || request.status !== 'In Progress'} onClick={() => void updateStatus(request._id, 'Resolved')} className="rounded-lg border border-emerald-200 px-2.5 py-2 text-[10px] font-bold text-emerald-700 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40">Resolve</button><button type="button" disabled={updatingId === request._id || request.status === 'Resolved'} onClick={() => openActivation(request)} className="inline-flex items-center gap-1 rounded-lg bg-[#1689c7] px-2.5 py-2 text-[10px] font-bold text-white hover:bg-[#0f6f9f] disabled:cursor-not-allowed disabled:opacity-40"><CheckCircle2 className="h-3 w-3" />Activate</button><button type="button" disabled={updatingId === request._id || request.status !== 'Resolved'} onClick={() => void updateStatus(request._id, 'Open')} className="rounded-lg border border-slate-200 px-2.5 py-2 text-[10px] font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Reopen</button></> : <><button type="button" disabled={updatingId === request._id || request.status !== 'Open'} onClick={() => void updateStatus(request._id, 'In Progress')} className="rounded-lg border border-blue-200 px-2.5 py-2 text-[10px] font-bold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40">Start review</button><button type="button" disabled={updatingId === request._id || request.status !== 'In Progress'} onClick={() => onNavigate('Items Management')} className="rounded-lg border border-emerald-200 px-2.5 py-2 text-[10px] font-bold text-emerald-700 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40">Open catalog</button><button type="button" disabled={updatingId === request._id || request.status !== 'In Progress'} onClick={() => void updateStatus(request._id, 'Resolved')} title="Mark resolved after sourcing or cataloging the requested material" className="rounded-lg bg-emerald-700 px-2.5 py-2 text-[10px] font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40">Mark resolved</button><button type="button" disabled={updatingId === request._id || request.status !== 'Resolved'} onClick={() => void updateStatus(request._id, 'Open')} className="rounded-lg border border-slate-200 px-2.5 py-2 text-[10px] font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Reopen</button></>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
            <span>Showing {filteredRequests.length ? (safePage - 1) * pageSize + 1 : 0} to {Math.min(safePage * pageSize, filteredRequests.length)} of {filteredRequests.length} {queueType === 'accounts' ? 'account' : 'material sourcing'} requests</span>
            <div className="flex items-center gap-2"><button type="button" disabled={safePage === 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-200 px-3 py-2 font-bold text-slate-700 disabled:opacity-40">Previous</button><span className="font-bold">Page {safePage} of {pageCount}</span><button type="button" disabled={safePage === pageCount} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 px-3 py-2 font-bold text-slate-700 disabled:opacity-40">Next</button></div>
          </div>
        </div>
      )}
      {activationRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={activateAccount}
            role="dialog"
            aria-modal="true"
            aria-labelledby="activate-account-title"
            className="max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="activate-account-title" className="text-xl font-black text-slate-900">Activate Account</h3>
                <p className="mt-1 text-sm text-slate-500">Create the role-based login for {activationRequest.name}.</p>
              </div>
              <button
                type="button"
                onClick={() => setActivationRequest(null)}
                disabled={updatingId === activationRequest._id}
                aria-label="Close activation dialog"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 space-y-4">
              <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
                <p><b>Email:</b> {activationRequest.email}</p>
                <p className="mt-1"><b>Requested role:</b> {activationRequest.requestedRole}</p>
              </div>
              <label className="block text-sm font-semibold text-slate-700">
                Employee ID
                <input
                  required
                  value={activationEmployeeId}
                  onChange={(event) => { setActivationEmployeeId(event.target.value); setActivationError(''); }}
                  placeholder="Enter employee ID"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Phone number
                <input
                  required
                  type="tel"
                  autoComplete="tel"
                  pattern="(?:\+251|0)[79][0-9]{8}"
                  value={activationPhone}
                  onChange={(event) => { setActivationPhone(event.target.value); setActivationError(''); }}
                  placeholder="+251912345678 or 0912345678"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Department
                <select
                  required
                  value={activationDepartment}
                  onChange={(event) => { setActivationDepartment(event.target.value); setActivationError(''); }}
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Select a department</option>
                  {DEPARTMENTS.map((department) => <option key={department} value={department}>{department}</option>)}
                </select>
                {activationRequest.department && !activationDepartment && (
                  <span className="mt-1.5 block text-xs font-normal text-amber-700">
                    The submitted department does not match the department list. Choose the correct department to continue.
                  </span>
                )}
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Set initial password
                <input
                  required
                  minLength="8"
                  type="password"
                  value={activationPassword}
                  onChange={(event) => setActivationPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </label>
            </div>
            {activationError && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{activationError}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setActivationRequest(null)}
                disabled={updatingId === activationRequest._id}
                className="min-h-11 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updatingId === activationRequest._id}
                className="flex min-h-11 items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-50"
              >
                {updatingId === activationRequest._id ? 'Activating...' : <><KeyRound className="h-4 w-4" />Activate Account</>}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
