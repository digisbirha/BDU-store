import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Loader2, RefreshCw, Search, UserRound } from 'lucide-react';
import requestService from '../../services/requestService';
import userService from '../../services/userService';
import { DEPARTMENTS, NATURAL_SCIENCE_DEPARTMENTS, SOCIAL_SCIENCE_DEPARTMENTS, STAFF_DEPARTMENTS } from '../../utils/constants';

const statusLabels = {
  approved_head: 'Approved by Head',
  authorized: 'Authorized',
  assigned: 'Assigned',
  ready: 'Ready for Issue',
  partially_issued: 'Partially Issued',
};

const quantityTotal = (request, field) => request.quantitySummary?.[field] || request.items?.reduce((total, line) => total + Number(line[field] || 0), 0) || 0;

export default function PropertyAdminRequestWorkflow({ mode }) {
  const [requests, setRequests] = useState([]);
  const [storekeepers, setStorekeepers] = useState([]);
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('All Departments');
  const [page, setPage] = useState(1);
  const pageSize = 8;
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const queueResponse = await requestService.getPropertyAdminQueue();
      setRequests(queueResponse.data.data || []);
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
    const text = `${request.requestId} ${request.requester?.name || ''} ${request.department || ''}`.toLowerCase();
    if (!text.includes(query.toLowerCase())) return false;
    if (department === 'All Social Sciences' && !SOCIAL_SCIENCE_DEPARTMENTS.includes(request.department)) return false;
    if (department === 'All Natural Sciences' && !NATURAL_SCIENCE_DEPARTMENTS.includes(request.department)) return false;
    if (department === 'All Staff' && !STAFF_DEPARTMENTS.includes(request.department)) return false;
    if (!['All Departments', 'All Staff', 'All Social Sciences', 'All Natural Sciences'].includes(department) && request.department !== department) return false;
    return mode === 'authorize' ? request.status === 'approved_head' : request.status === 'authorized' && Boolean(request.clerkVerifiedAt);
  }), [department, mode, query, requests]);
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pagedRequests = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const update = async (request, action, storekeeperId) => {
    setWorkingId(request._id);
    try {
      const response = action === 'authorize'
        ? await requestService.authorize(request._id, { comments: 'Authorized for store operations.' })
        : await requestService.assign(request._id, storekeeperId);
      setRequests((current) => current.map((entry) => entry._id === request._id ? { ...entry, ...(response.data.data || {}) } : entry));
      setNotice(action === 'authorize' ? `${request.requestId} authorized.` : `${request.requestId} assigned to the Storekeeper.`);
    } catch (error) {
      setNotice(error.response?.data?.message || 'The request action could not be completed.');
    } finally {
      setWorkingId('');
    }
  };

  return (
    <div className="mx-auto max-w-[1180px] space-y-5 p-5 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-emerald-700">Property Administration <span className="px-1 text-slate-400">›</span> {mode === 'authorize' ? 'Authorize Requests' : 'Assign to Storekeeper'}</p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">{mode === 'authorize' ? 'Authorize Requests' : 'Assign to Storekeeper'}</h2>
          <p className="mt-1 text-[11px] text-slate-500">{mode === 'authorize' ? 'Authorize Head-approved requests for store operations.' : 'Assign Clerk-verified requests to an active Storekeeper.'}</p>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"><RefreshCw className="h-3.5 w-3.5" />Refresh</button>
      </div>
      {notice && <p role="status" className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700">{notice}</p>}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <label className="relative block min-w-[260px] flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search request, employee, or department" className="h-9 w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs" /></label>
          <label className="text-[10px] font-bold text-slate-600">Department<select value={department} onChange={(event) => { setDepartment(event.target.value); setPage(1); }} className="mt-1 block h-9 min-w-[210px] rounded-md border border-slate-200 bg-white px-2 text-xs font-normal text-slate-800"><option>All Departments</option><option>All Social Sciences</option><option>All Natural Sciences</option>{DEPARTMENTS.map((value) => <option key={value}>{value}</option>)}</select></label>
        </div>
        <p className="mt-3 text-[11px] font-semibold text-slate-500">{visible.length} request{visible.length === 1 ? '' : 's'} ready in this authorization view</p>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs"><thead className="bg-slate-50"><tr>{['Request', 'Employee', 'Department', 'Materials', 'Requested', 'Approved', 'Status', 'Action'].map((heading) => <th key={heading} className="px-3 py-2">{heading}</th>)}</tr></thead><tbody>
          {loading ? <tr><td colSpan="8" className="px-3 py-8 text-center text-slate-500"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr> : visible.length === 0 ? <tr><td colSpan="8" className="px-3 py-8 text-center text-slate-500">No requests in this workflow stage.</td></tr> : pagedRequests.map((request) => <tr key={request._id} className="border-t border-slate-100"><td className="px-3 py-3 font-bold">{request.requestId}</td><td className="px-3 py-3">{request.requester?.name || 'Unknown'}</td><td className="px-3 py-3">{request.department}</td><td className="px-3 py-3">{request.items?.map((line) => line.item?.name).filter(Boolean).join(', ') || 'Material request'}</td><td className="px-3 py-3">{quantityTotal(request, 'requestedQuantity')}</td><td className="px-3 py-3">{quantityTotal(request, 'approvedQuantity')}</td><td className="px-3 py-3">{statusLabels[request.status] || request.status}</td><td className="px-3 py-3">{mode === 'authorize' ? <button type="button" disabled={workingId === request._id} onClick={() => void update(request, 'authorize')} className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50"><Check className="h-3.5 w-3.5" />Authorize</button> : <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600"><UserRound className="h-3.5 w-3.5" /><select disabled={workingId === request._id} defaultValue={request.assignedStorekeeper?._id || ''} onChange={(event) => { if (event.target.value) void update(request, 'assign', event.target.value); }} className="h-8 rounded border border-slate-200 px-2 text-[10px]"><option value="">Select Storekeeper</option>{storekeepers.map((user) => <option key={user._id} value={user._id}>{user.name}</option>)}</select></label>}</td></tr>)}
        </tbody></table></div>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500"><span>Showing {visible.length ? (currentPage - 1) * pageSize + 1 : 0}-{Math.min(currentPage * pageSize, visible.length)} of {visible.length}</span><div className="flex items-center gap-2"><button type="button" disabled={currentPage === 1} onClick={() => setPage((value) => value - 1)} className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40">Previous</button><span>Page {currentPage} of {pageCount}</span><button type="button" disabled={currentPage === pageCount} onClick={() => setPage((value) => value + 1)} className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40">Next</button></div></div>
      </section>
    </div>
  );
}
