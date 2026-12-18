import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, CheckCircle2, Database, Download, Filter, RefreshCw, Settings2, ShieldCheck, Users } from 'lucide-react';
import reportService from '../../services/reportService';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_PERMISSIONS } from '../../../../shared/rolePermissions.js';

const modules = ['All Modules', 'User', 'MaterialRequest', 'Inventory', 'Asset', 'StockTransaction', 'Document', 'LostAssetCase'];
const severities = ['All Severities', 'info', 'success', 'warning', 'error', 'critical'];
const roleLabels = { admin: 'Administrator', property_admin: 'Property Administrator', head: 'Department Head', clerk: 'Clerk', storekeeper: 'Storekeeper', requester: 'Requester / Employee' };
const formatNumber = (value) => Number(value || 0).toLocaleString();
const EmptyState = ({ message }) => <div className="py-10 text-center text-xs text-slate-500">{message || 'No records match these filters.'}</div>;

function SummaryCard({ label, value, Icon, tone }) {
  return <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-2"><div><p className="text-[10px] font-bold text-slate-500">{label}</p><p className="mt-2 text-lg font-extrabold text-slate-800">{formatNumber(value)}</p><p className="mt-1 text-[9px] text-slate-500">Current result set</p></div><span className={`flex h-8 w-8 items-center justify-center rounded-md ${tone}`}><Icon className="h-4 w-4" /></span></div></div>;
}

export default function SystemActivityView() {
  const { user } = useAuth();
  const requestId = useRef(0);
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [module, setModule] = useState('All Modules');
  const [severity, setSeverity] = useState('All Severities');
  const [role, setRole] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const allowedPermissions = ROLE_PERMISSIONS[user?.role] || [];
  const effectivePermissions = Array.isArray(user?.permissions)
    ? user.permissions.filter((permission) => allowedPermissions.includes(permission))
    : allowedPermissions;
  const canViewActivity = user?.role === 'admin' && effectivePermissions.includes('audit.view');

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const loadLogs = useCallback(async (page = 1) => {
    const activeRequestId = ++requestId.current;
    if (!canViewActivity) {
      setLoading(false);
      setError('Your active role does not have permission to view system activity.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await reportService.auditLog({ page, limit: 25, search: debouncedQuery || undefined, module: module === 'All Modules' ? undefined : module, severity: severity === 'All Severities' ? undefined : severity, role: role || undefined, startDate: startDate || undefined, endDate: endDate || undefined });
      if (activeRequestId !== requestId.current) return;
      setLogs(response.data.data || []);
      setPagination(response.data.pagination || { page, pages: 1, total: 0 });
    } catch (requestError) {
      if (activeRequestId === requestId.current) {
        setLogs([]);
        setError(requestError.response?.data?.message || 'Unable to load system activity.');
      }
    } finally { if (activeRequestId === requestId.current) setLoading(false); }
  }, [canViewActivity, debouncedQuery, endDate, module, role, severity, startDate]);

  useEffect(() => { const timer = window.setTimeout(() => { void loadLogs(1); }, 0); return () => window.clearTimeout(timer); }, [loadLogs]);

  const totals = useMemo(() => ({ user: logs.filter((log) => log.actorRole !== 'system').length, system: logs.filter((log) => log.actorRole === 'system').length, changes: logs.filter((log) => log.previousValue || log.newValue).length, workflow: logs.filter((log) => /request|approve|reject|issue|transaction/i.test(`${log.action} ${log.entity}`)).length }), [logs]);
  const daily = useMemo(() => logs.reduce((counts, log) => { const day = new Date(log.createdAt).toLocaleDateString(); counts[day] = (counts[day] || 0) + 1; return counts; }, {}), [logs]);

  const resetFilters = () => { setQuery(''); setDebouncedQuery(''); setModule('All Modules'); setRole(''); setSeverity('All Severities'); setStartDate(''); setEndDate(''); };
  const exportLogs = () => { const csv = ['Time,User,Role,Action,Module,Severity,Department,Description', ...logs.map((log) => [log.createdAt, log.actor?.name || 'System', log.actorRole, log.action, log.module, log.severity, log.actorDepartment || '', log.description || ''].map((value) => { const text = String(value ?? ''); const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text; return `"${safe.replaceAll('"', '""')}"`; }).join(','))].join('\n'); const objectUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const link = document.createElement('a'); link.href = objectUrl; link.download = 'bdu-smart-store-system-activity.csv'; link.click(); window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0); };

  return <div className="min-h-[calc(100vh-72px)] bg-[#f7faff] p-4 sm:p-5 lg:p-7"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold text-slate-400"><span>Dashboard</span><span>›</span><span className="text-blue-600">System Activity</span></div><h1 className="text-2xl font-extrabold tracking-tight text-slate-900">System Activity</h1><p className="mt-1 text-xs text-slate-500">Authenticated audit records from the system of record.</p></div><div className="flex gap-2"><button type="button" onClick={() => void loadLogs(pagination.page)} className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-700"><RefreshCw className="h-3.5 w-3.5" />Refresh</button><button type="button" onClick={exportLogs} disabled={!logs.length} className="flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-2 text-[10px] font-bold text-white disabled:opacity-40"><Download className="h-3.5 w-3.5" />Export</button></div></div>
    <div className={`mb-4 flex flex-wrap items-center gap-2 rounded-lg border px-4 py-3 text-xs ${canViewActivity ? 'border-blue-100 bg-blue-50/70' : 'border-amber-200 bg-amber-50'}`}><ShieldCheck className={`h-4 w-4 ${canViewActivity ? 'text-blue-700' : 'text-amber-700'}`} /><span className="font-bold text-slate-700">Active role: {roleLabels[user?.role] || user?.role || 'Unknown'}</span><span className="text-slate-400" aria-hidden="true">·</span><span className={`font-semibold ${canViewActivity ? 'text-blue-800' : 'text-amber-800'}`}>{canViewActivity ? 'audit.view enabled' : 'audit.view permission required'}</span></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><SummaryCard label="User Actions" value={totals.user} Icon={Users} tone="bg-blue-50 text-[#1689c7]" /><SummaryCard label="System Actions" value={totals.system} Icon={Settings2} tone="bg-slate-100 text-slate-600" /><SummaryCard label="Data Changes" value={totals.changes} Icon={Database} tone="bg-amber-50 text-amber-600" /><SummaryCard label="Requests & Approvals" value={totals.workflow} Icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" /></div>
    <section className="mt-4 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><label className="min-w-[220px] flex-1 text-xs font-semibold">Search<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Action, entity, description, department" className="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label><label className="text-xs font-semibold">Module<select value={module} onChange={(event) => setModule(event.target.value)} className="mt-1.5 h-10 w-40 rounded-md border border-slate-200 bg-white px-2 text-sm">{modules.map((value) => <option key={value}>{value}</option>)}</select></label><label className="text-xs font-semibold">Role<select value={role} onChange={(event) => setRole(event.target.value)} className="mt-1.5 h-10 w-44 rounded-md border border-slate-200 bg-white px-2 text-sm"><option value="">All roles</option>{Object.keys(ROLE_PERMISSIONS).map((value) => <option key={value} value={value}>{roleLabels[value] || value}</option>)}</select></label><label className="text-xs font-semibold">Severity<select value={severity} onChange={(event) => setSeverity(event.target.value)} className="mt-1.5 h-10 w-36 rounded-md border border-slate-200 bg-white px-2 text-sm">{severities.map((value) => <option key={value} value={value}>{value}</option>)}</select></label><label className="text-xs font-semibold">From<input type="date" value={startDate} max={endDate || undefined} onChange={(event) => setStartDate(event.target.value)} className="mt-1.5 h-10 rounded-md border border-slate-200 px-2 text-sm" /></label><label className="text-xs font-semibold">To<input type="date" value={endDate} min={startDate || undefined} onChange={(event) => setEndDate(event.target.value)} className="mt-1.5 h-10 rounded-md border border-slate-200 px-2 text-sm" /></label><button type="button" onClick={resetFilters} className="flex h-10 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-sm font-bold text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"><Filter className="h-4 w-4" />Reset filters</button><button type="button" onClick={() => void loadLogs(1)} disabled={loading || !canViewActivity} className="flex h-10 items-center gap-1.5 rounded-md border border-blue-300 px-3 text-sm font-bold text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-50"><Filter className="h-4 w-4" />Apply</button></section>
    {error && <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">{error}</div>}
    <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_220px]"><section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 p-4"><h2 className="text-xs font-extrabold text-slate-800">Audit Records <span className="ml-1 rounded-full bg-blue-50 px-2 py-0.5 text-[9px] text-blue-700">{formatNumber(pagination.total)}</span></h2></div>{loading ? <div className="py-16 text-center text-xs text-slate-500">Loading audit records...</div> : logs.length ? <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-[10px]"><thead className="border-b border-slate-100 text-slate-500"><tr>{['Time', 'User', 'Role', 'Action', 'Module', 'Severity', 'Department', 'Details'].map((heading) => <th key={heading} className="px-3 py-3 font-extrabold">{heading}</th>)}</tr></thead><tbody>{logs.map((log) => <tr key={log._id} className="border-b border-slate-100"><td className="px-3 py-3 text-slate-500">{new Date(log.createdAt).toLocaleString()}</td><td className="px-3 py-3 font-semibold">{log.actor?.name || 'System'}</td><td className="px-3 py-3 text-slate-600">{log.actorRole}</td><td className="px-3 py-3 font-semibold">{log.action}</td><td className="px-3 py-3 text-slate-600">{log.module}</td><td className="px-3 py-3"><span className="rounded bg-slate-100 px-2 py-1 font-bold">{log.severity}</span></td><td className="px-3 py-3 text-slate-600">{log.actorDepartment || '-'}</td><td className="max-w-[240px] px-3 py-3 text-slate-600">{log.description || '-'}</td></tr>)}</tbody></table></div> : <EmptyState message="No audit records match the selected filters." />}<div className="flex items-center justify-between border-t border-slate-100 p-3 text-[10px] text-slate-500"><span>Page {pagination.page} of {Math.max(pagination.pages || 1, 1)}</span><div className="flex gap-2"><button type="button" disabled={pagination.page <= 1 || loading} onClick={() => void loadLogs(pagination.page - 1)} className="rounded border border-slate-200 px-3 py-1.5 font-bold disabled:opacity-40">Previous</button><button type="button" disabled={pagination.page >= pagination.pages || loading} onClick={() => void loadLogs(pagination.page + 1)} className="rounded border border-slate-200 px-3 py-1.5 font-bold disabled:opacity-40">Next</button></div></div></section><aside className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><h2 className="text-xs font-extrabold text-slate-800">Daily Activity</h2>{Object.keys(daily).length ? <div className="mt-3 space-y-2">{Object.entries(daily).map(([day, count]) => <div key={day} className="flex items-center justify-between text-[10px]"><span className="text-slate-500">{day}</span><b>{count}</b></div>)}</div> : <EmptyState message="No daily activity." />}<div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-[10px] text-slate-500"><Activity className="h-4 w-4 text-blue-600" />Derived from returned audit records</div></aside></div>
  </div>;
}
