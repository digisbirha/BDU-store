import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Eye, LockKeyhole, RefreshCw, Search, ShieldCheck, Users, XCircle } from 'lucide-react';
import userService from '../../services/userService';
import { DEPARTMENTS } from '../../../../shared/departments.js';

const PAGE_SIZE = 12;
const roleLabels = { admin: 'Admin', clerk: 'Clerk', head: 'Head', property_admin: 'Property Admin', storekeeper: 'Storekeeper', requester: 'User (Requester)' };
const roleStyles = { admin: 'bg-red-50 text-red-600', property_admin: 'bg-purple-50 text-purple-700', storekeeper: 'bg-amber-50 text-amber-700', head: 'bg-emerald-50 text-emerald-700', clerk: 'bg-sky-50 text-sky-700', requester: 'bg-blue-50 text-blue-700' };
const statusLabels = { active: 'Active', suspended: 'Inactive', pending: 'Pending', rejected: 'Rejected' };

function Stat({ title, value, subtitle, tone, Icon }) { return <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between"><div><p className={`text-[10px] font-bold ${tone}`}>{title}</p><p className="mt-2 text-2xl font-extrabold text-slate-900">{value}</p><p className="mt-1 text-[10px] text-slate-500">{subtitle}</p></div><span className={`flex h-10 w-10 items-center justify-center rounded-lg ${tone.replace('text-', 'bg-').replace('600', '100')} ${tone}`}><Icon className="h-5 w-5" /></span></div></div>; }
function Role({ value }) { return <span className={`rounded px-2 py-1 text-[9px] font-bold ${roleStyles[value] || 'bg-slate-100 text-slate-600'}`}>{roleLabels[value] || value || 'Unknown'}</span>; }
function Status({ value }) { return <span className={`rounded px-2 py-1 text-[9px] font-bold ${value === 'active' ? 'bg-emerald-50 text-emerald-700' : value === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>{statusLabels[value] || value || 'Unknown'}</span>; }

export default function ClerkUsersDirectoryView() {
  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, pending: 0, suspended: 0 });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [selectedId, setSelectedId] = useState('');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setNotice('');
    try {
      const response = await userService.directory({ page, limit: PAGE_SIZE, search: query.trim() || undefined, role: role || undefined, department: department || undefined, status: status || undefined });
      const data = Array.isArray(response.data?.data) ? response.data.data : [];
      setUsers(data);
      setPagination(response.data?.pagination || { page, pages: 1, total: data.length });
      setSummary(response.data?.summary || { total: 0, active: 0, pending: 0, suspended: 0 });
      setLastUpdated(new Date());
      setSelectedId((current) => data.some((user) => user._id === current) ? current : data[0]?._id || '');
    } catch (error) {
      setNotice(error.response?.data?.message || 'The live user directory could not be loaded.');
    } finally { setLoading(false); }
  }, [page, query, role, department, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadUsers(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadUsers]);

  useEffect(() => {
    const timer = window.setInterval(() => { void loadUsers(); }, 60000);
    return () => window.clearInterval(timer);
  }, [loadUsers]);

  const updateFilter = (setter) => (event) => { setter(event.target.value); setPage(1); };
  const selected = users.find((user) => user._id === selectedId) || users[0];
  const totalPages = Math.max(1, pagination.pages || 1);
  const firstRecord = pagination.total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const lastRecord = Math.min(page * PAGE_SIZE, pagination.total || 0);

  return <div className="mx-auto max-w-[1180px] space-y-4 p-4 lg:p-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold text-blue-700">Dashboard <span className="px-1 text-slate-400">›</span> Users Directory</p><h2 className="mt-1 text-2xl font-extrabold text-[#102b50]">Users Directory</h2><p className="mt-1 text-[11px] text-slate-500">Search and inspect live accounts. Clerk access is read-only for account safety.</p></div><button type="button" onClick={() => void loadUsers()} disabled={loading} className="inline-flex items-center gap-1 rounded border border-blue-200 bg-white px-3 py-2 text-[10px] font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />Refresh directory</button></div><section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><Stat title="Total Users" value={summary.total} subtitle="All live records" tone="text-blue-600" Icon={Users} /><Stat title="Active Users" value={summary.active} subtitle="Currently active" tone="text-emerald-600" Icon={CheckCircle2} /><Stat title="Inactive Users" value={summary.suspended} subtitle="Suspended accounts" tone="text-amber-600" Icon={XCircle} /><Stat title="Pending Users" value={summary.pending} subtitle="Awaiting approval" tone="text-red-600" Icon={LockKeyhole} /><Stat title="Showing" value={pagination.total || 0} subtitle="Matching filters" tone="text-purple-600" Icon={ShieldCheck} /></section>{notice && <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{notice}</p>}<section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-wrap items-center gap-2"><label className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={query} onChange={updateFilter(setQuery)} placeholder="Search name, email, ID, or department" className="h-9 w-full rounded-md border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-blue-400" /></label><select value={role} onChange={updateFilter(setRole)} aria-label="Filter by role" className="h-9 rounded-md border border-slate-200 px-2 text-[10px]"><option value="">All Roles</option>{Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><select value={department} onChange={updateFilter(setDepartment)} aria-label="Filter by department" className="h-9 max-w-[190px] rounded-md border border-slate-200 px-2 text-[10px]"><option value="">All Departments</option>{DEPARTMENTS.map((value) => <option key={value} value={value}>{value}</option>)}</select><select value={status} onChange={updateFilter(setStatus)} aria-label="Filter by status" className="h-9 rounded-md border border-slate-200 px-2 text-[10px]"><option value="">All Statuses</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div></section><section className="grid gap-4 xl:grid-cols-[1fr_260px]"><div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-[#f4f8fc] text-[10px] uppercase tracking-wide text-slate-500"><tr>{['User', 'Email', 'Role', 'Department', 'Status', 'Last activity', 'View'].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead><tbody>{loading ? <tr><td colSpan="7" className="px-4 py-12 text-center text-xs text-slate-500">Loading live users...</td></tr> : users.length ? users.map((user) => <tr key={user._id} onClick={() => setSelectedId(user._id)} className={`cursor-pointer border-t border-slate-100 ${selected?._id === user._id ? 'bg-blue-50' : 'hover:bg-slate-50'}`}><td className="px-3 py-3"><p className="font-bold text-slate-800">{user.name}</p><p className="mt-1 text-[10px] text-slate-500">{user.employeeId || 'No employee ID'}</p></td><td className="px-3 py-3 text-slate-600">{user.email}</td><td className="px-3 py-3"><Role value={user.role} /></td><td className="px-3 py-3 text-slate-600">{user.department || 'Unassigned'}</td><td className="px-3 py-3"><Status value={user.status} /></td><td className="px-3 py-3 text-slate-500">{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'No recorded login'}</td><td className="px-3 py-3"><button type="button" onClick={(event) => { event.stopPropagation(); setSelectedId(user._id); }} aria-label={`View ${user.name}`} className="rounded border border-blue-200 p-2 text-blue-700 hover:bg-blue-50"><Eye className="h-3.5 w-3.5" /></button></td></tr>) : <tr><td colSpan="7" className="px-4 py-12 text-center text-xs text-slate-500">No users match the selected filters.</td></tr>}</tbody></table></div>{selected ? <aside className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-2"><div><p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">Selected user</p><h3 className="mt-1 text-lg font-extrabold text-[#102b50]">{selected.name}</h3></div><Status value={selected.status} /></div><dl className="mt-5 space-y-3 text-[10px]"><div><dt className="font-bold text-slate-500">Email</dt><dd className="mt-1 break-all text-slate-800">{selected.email}</dd></div><div><dt className="font-bold text-slate-500">Employee ID</dt><dd className="mt-1 text-slate-800">{selected.employeeId || 'Not assigned'}</dd></div><div><dt className="font-bold text-slate-500">Role</dt><dd className="mt-1"><Role value={selected.role} /></dd></div><div><dt className="font-bold text-slate-500">Department</dt><dd className="mt-1 text-slate-800">{selected.department || 'Unassigned'}</dd></div><div><dt className="font-bold text-slate-500">Account created</dt><dd className="mt-1 text-slate-800">{selected.createdAt ? new Date(selected.createdAt).toLocaleDateString() : 'Not available'}</dd></div></dl><div className="mt-5 rounded-md border border-blue-100 bg-blue-50 p-3 text-[10px] leading-5 text-blue-800"><b>Clerk protection</b><br />Account changes are restricted to authorized administrators.</div></aside> : <aside className="rounded-lg border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">Select a user to inspect the account summary.</aside>}</section><div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-[10px] shadow-sm"><span className="text-slate-500">Showing <b className="text-slate-700">{firstRecord}-{lastRecord}</b> of <b className="text-slate-700">{pagination.total || 0}</b> matching users · Page <b className="text-slate-700">{page}</b> of <b className="text-slate-700">{totalPages}</b></span><div className="flex gap-2"><button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || loading} className="inline-flex items-center gap-1 rounded border border-slate-200 px-3 py-2 font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" />Previous</button><button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages || loading} className="inline-flex items-center gap-1 rounded border border-blue-200 px-3 py-2 font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-40">Next<ChevronRight className="h-3.5 w-3.5" /></button></div></div></div>;
}
