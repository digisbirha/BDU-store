import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  FilterX,
  RefreshCw,
  Search,
  ShieldAlert,
  UserRound,
  Users,
  X,
} from "lucide-react";
import reportService from "../../services/reportService";
import { ROLE_PERMISSIONS } from "../../../../shared/rolePermissions.js";

const PAGE_SIZE = 25;
const roleLabels = {
  admin: "Administrator",
  property_admin: "Property Administrator",
  head: "Department Head",
  clerk: "Clerk",
  storekeeper: "Storekeeper",
  requester: "Requester / Employee",
};
const severityStyles = {
  info: "bg-sky-50 text-sky-700",
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-800",
  error: "bg-rose-50 text-rose-700",
  critical: "bg-red-100 text-red-800",
};

const displayRole = (role) => roleLabels[role] || role || "Unknown role";
const displayAction = (action = "") => action
  .split(/[._]/)
  .filter(Boolean)
  .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
  .join(" ") || "Activity";
const formatTimestamp = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
};
const csvCell = (value) => {
  const text = String(value ?? "");
  const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
};

function SeverityChip({ severity }) {
  const label = severity || "info";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${severityStyles[label] || severityStyles.info}`}>{label}</span>;
}

function StatCard({ label, value, detail, Icon, tone }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-semibold text-slate-500">{label}</p>
          <p className="mt-1 text-xl font-extrabold text-slate-900">{value}</p>
          <p className="mt-1 text-[11px] text-slate-500">{detail}</p>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, children }) {
  return (
    <div className="border-b border-slate-100 py-3 last:border-0">
      <dt className="text-[11px] font-semibold text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-slate-800">{children || "Not recorded"}</dd>
    </div>
  );
}

export default function AuditLogsLiveView() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, pages: 0 });
  const [selectedLog, setSelectedLog] = useState(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [debouncedModule, setDebouncedModule] = useState("");
  const [debouncedAction, setDebouncedAction] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
      setDebouncedModule(moduleFilter.trim());
      setDebouncedAction(actionFilter.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query, moduleFilter, actionFilter]);

  const params = useMemo(() => ({
    page,
    limit: PAGE_SIZE,
    ...(debouncedQuery ? { search: debouncedQuery } : {}),
    ...(roleFilter ? { role: roleFilter } : {}),
    ...(severityFilter ? { severity: severityFilter } : {}),
    ...(debouncedModule ? { module: debouncedModule } : {}),
    ...(debouncedAction ? { action: debouncedAction } : {}),
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  }), [page, debouncedQuery, roleFilter, severityFilter, debouncedModule, debouncedAction, startDate, endDate]);

  const loadLogs = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const response = await reportService.auditLog(params);
      if (currentRequestId !== requestId.current) return;
      const data = Array.isArray(response.data?.data) ? response.data.data : [];
      setLogs(data);
      setPagination(response.data?.pagination || { page, limit: PAGE_SIZE, total: data.length, pages: 1 });
      setSelectedLog((current) => data.find((log) => log._id === current?._id) || data[0] || null);
    } catch (requestError) {
      if (currentRequestId === requestId.current) {
        setError(requestError.response?.data?.message || "Audit logs could not be loaded. Check your connection and try again.");
      }
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, [params, page]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const pageCount = Math.max(1, pagination.pages || Math.ceil(pagination.total / PAGE_SIZE));
  const pageStart = pagination.total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const pageEnd = Math.min(page * PAGE_SIZE, pagination.total);
  const uniqueActors = new Set(logs.map((log) => log.actor?._id || log.actor?.email).filter(Boolean)).size;
  const activeRoles = new Set(logs.map((log) => log.actorRole).filter(Boolean)).size;
  const alertCount = logs.filter((log) => ["warning", "error", "critical"].includes(log.severity)).length;

  const resetFilters = () => {
    setQuery("");
    setDebouncedQuery("");
    setRoleFilter("");
    setSeverityFilter("");
    setModuleFilter("");
    setActionFilter("");
    setDebouncedModule("");
    setDebouncedAction("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const exportLogs = () => {
    if (!logs.length) return;
    setExporting(true);
    const headings = ["Date & Time", "Actor", "Email", "Role at Event", "Department", "Action", "Module", "Details", "Severity", "IP Address"];
    const rows = logs.map((log) => [
      formatTimestamp(log.createdAt),
      log.actor?.name || "Unknown actor",
      log.actor?.email,
      displayRole(log.actorRole),
      log.actorDepartment,
      displayAction(log.action),
      log.module || log.entity,
      log.description,
      log.severity,
      log.ipAddress,
    ]);
    const csv = [headings, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const objectUrl = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `bdu-audit-logs-page-${page}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
    setExporting(false);
  };

  const actor = selectedLog?.actor;
  const currentRole = actor?.role || selectedLog?.actorRole;
  const allowedPermissions = ROLE_PERMISSIONS[currentRole] || [];
  const currentPermissions = actor
    ? (Array.isArray(actor.permissions) ? actor.permissions.filter((permission) => allowedPermissions.includes(permission)) : allowedPermissions)
    : [];
  const permissionsRecorded = Array.isArray(selectedLog?.newValue?.permissions)
    ? selectedLog.newValue.permissions
    : null;

  return (
    <div className="min-h-[calc(100vh-72px)] bg-[#f7faff] p-4 sm:p-5 lg:p-7">
      <div className="mx-auto max-w-[1600px]">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-500">
              <span>Dashboard</span><span aria-hidden="true">›</span><span>Governance</span><span aria-hidden="true">›</span><span className="text-blue-700">Audit Logs</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Audit Logs</h1>
            <p className="mt-1 text-sm text-slate-600">Review real system events, recorded roles, access changes, and outcomes.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => void loadLogs()} disabled={loading} className="flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-wait disabled:opacity-60">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />Refresh
            </button>
            <button type="button" onClick={exportLogs} disabled={!logs.length || exporting} className="flex min-h-10 items-center gap-2 rounded-lg bg-blue-700 px-3 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
              <Download className="h-4 w-4" aria-hidden="true" />{exporting ? "Preparing..." : "Export page"}
            </button>
          </div>
        </header>

        <section aria-label="Audit log summary" className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Matching events" value={pagination.total.toLocaleString()} detail="Across current filters" Icon={FileText} tone="bg-indigo-50 text-indigo-700" />
          <StatCard label="Actors on this page" value={uniqueActors} detail="Distinct recorded accounts" Icon={UserRound} tone="bg-emerald-50 text-emerald-700" />
          <StatCard label="Roles represented" value={activeRoles} detail="Recorded actor roles" Icon={Users} tone="bg-sky-50 text-sky-700" />
          <StatCard label="Alerts on this page" value={alertCount} detail="Warning, error, or critical" Icon={ShieldAlert} tone="bg-amber-50 text-amber-800" />
        </section>

        <section aria-label="Audit log filters" className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <label className="min-w-[220px] flex-1 text-xs font-semibold text-slate-600">
            Search events
            <span className="relative mt-1 block">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" aria-hidden="true" />
              <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Actor, action, module, details..." className="h-10 w-full rounded-md border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </span>
          </label>
          <label className="text-xs font-semibold text-slate-600">Role at event
            <select value={roleFilter} onChange={(event) => { setRoleFilter(event.target.value); setPage(1); }} className="mt-1 block h-10 min-w-44 rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
              <option value="">All roles</option>
              {Object.keys(ROLE_PERMISSIONS).map((role) => <option key={role} value={role}>{displayRole(role)}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600">Severity
            <select value={severityFilter} onChange={(event) => { setSeverityFilter(event.target.value); setPage(1); }} className="mt-1 block h-10 min-w-36 rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
              <option value="">All severity</option>
              {Object.keys(severityStyles).map((severity) => <option key={severity} value={severity}>{severity}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600">Module
            <input value={moduleFilter} onChange={(event) => { setModuleFilter(event.target.value); setPage(1); }} placeholder="Any module" className="mt-1 block h-10 w-36 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </label>
          <label className="text-xs font-semibold text-slate-600">Action
            <input value={actionFilter} onChange={(event) => { setActionFilter(event.target.value); setPage(1); }} placeholder="Any action" className="mt-1 block h-10 w-40 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </label>
          <label className="text-xs font-semibold text-slate-600">From
            <input type="date" value={startDate} max={endDate || undefined} onChange={(event) => { setStartDate(event.target.value); setPage(1); }} className="mt-1 block h-10 rounded-md border border-slate-200 px-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </label>
          <label className="text-xs font-semibold text-slate-600">To
            <input type="date" value={endDate} min={startDate || undefined} onChange={(event) => { setEndDate(event.target.value); setPage(1); }} className="mt-1 block h-10 rounded-md border border-slate-200 px-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </label>
          <button type="button" onClick={resetFilters} className="flex h-10 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
            <FilterX className="h-4 w-4" aria-hidden="true" />Reset
          </button>
        </section>

        {error && <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800"><span>{error}</span><button type="button" onClick={() => void loadLogs()} className="shrink-0 underline">Retry</button></div>}

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <section aria-label="Audit event results" className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600">
                  <tr>{["Date & time", "Actor", "Role at event", "Action", "Module", "Severity", "Details"].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading && !logs.length ? (
                    <tr><td colSpan="7" className="px-4 py-14 text-center text-sm text-slate-500">Loading audit events...</td></tr>
                  ) : !logs.length ? (
                    <tr><td colSpan="7" className="px-4 py-14 text-center text-sm text-slate-500">{error ? "Audit events are unavailable." : "No audit events match these filters."}</td></tr>
                  ) : logs.map((log) => (
                    <tr key={log._id} className={selectedLog?._id === log._id ? "bg-blue-50/60" : "hover:bg-slate-50"}>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600">{formatTimestamp(log.createdAt)}</td>
                      <td className="px-3 py-3">
                        <button type="button" onClick={() => setSelectedLog(log)} className="text-left focus-visible:outline-none focus-visible:underline focus-visible:decoration-blue-600">
                          <span className="block font-bold text-slate-800">{log.actor?.name || "Unknown actor"}</span>
                          <span className="mt-0.5 block text-xs text-slate-500">{log.actor?.email || "Account unavailable"}</span>
                        </button>
                      </td>
                      <td className="px-3 py-3 text-xs font-semibold text-slate-700">{displayRole(log.actorRole)}</td>
                      <td className="px-3 py-3 text-xs font-semibold text-slate-800">{displayAction(log.action)}</td>
                      <td className="px-3 py-3 text-xs text-slate-600">{log.module || log.entity || "Unknown"}</td>
                      <td className="px-3 py-3"><SeverityChip severity={log.severity} /></td>
                      <td className="max-w-[220px] px-3 py-3">
                        <button type="button" onClick={() => setSelectedLog(log)} className="max-w-full truncate text-left text-xs font-semibold text-blue-700 hover:text-blue-900 focus-visible:outline-none focus-visible:underline" title={log.description || log.entity}>
                          {log.description || log.entity || "Inspect event"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
              <span aria-live="polite">Showing {pageStart}–{pageEnd} of {pagination.total.toLocaleString()} events</span>
              <nav aria-label="Audit log pages" className="flex items-center gap-2">
                <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} aria-label="Previous page" className="rounded-md border border-slate-200 p-2 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
                <span className="min-w-24 text-center text-xs font-semibold">Page {page} of {pageCount}</span>
                <button type="button" disabled={page >= pageCount || loading} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} aria-label="Next page" className="rounded-md border border-slate-200 p-2 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
              </nav>
            </div>
          </section>

          <aside aria-label="Selected audit event details" className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div><p className="text-xs font-bold uppercase text-blue-700">Event details</p><h2 className="mt-1 text-base font-extrabold text-slate-900">{selectedLog ? displayAction(selectedLog.action) : "Select an event"}</h2></div>
              {selectedLog && <SeverityChip severity={selectedLog.severity} />}
            </div>
            {selectedLog ? (
              <>
                <dl className="mt-1">
                  <Detail label="Recorded at">{formatTimestamp(selectedLog.createdAt)}</Detail>
                  <Detail label="Actor">{selectedLog.actor?.name}{selectedLog.actor?.email ? ` · ${selectedLog.actor.email}` : ""}</Detail>
                  <Detail label="Role at event">{displayRole(selectedLog.actorRole)}</Detail>
                  <Detail label="Current role">{actor ? displayRole(actor.role) : "Account unavailable"}</Detail>
                  <Detail label="Current account status">{actor ? (actor.isActive && actor.status === "active" ? "Active" : actor.status || "Inactive") : "Unknown"}</Detail>
                  <Detail label="Department">{selectedLog.actorDepartment || actor?.department}</Detail>
                  <Detail label="Module / entity">{selectedLog.module || selectedLog.entity}</Detail>
                  <Detail label="Record ID">{selectedLog.entityId}</Detail>
                  <Detail label="IP address">{selectedLog.ipAddress}</Detail>
                  <Detail label="Description">{selectedLog.description}</Detail>
                  {selectedLog.previousValue?.role || selectedLog.newValue?.role ? <Detail label="Role change">{displayRole(selectedLog.previousValue?.role)} → {displayRole(selectedLog.newValue?.role)}</Detail> : null}
                </dl>
                {actor && (
                  <section className="mt-4 border-t border-slate-100 pt-4">
                    <h3 className="text-xs font-bold text-slate-800">Current effective permissions</h3>
                    <p className="mt-1 text-[11px] text-slate-500">Current account access; historical permissions are shown separately when the event records them.</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {currentPermissions.length ? currentPermissions.map((permission) => <span key={permission} className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-700">{permission}</span>) : <span className="text-xs text-slate-500">No effective permissions.</span>}
                    </div>
                  </section>
                )}
                {permissionsRecorded && (
                  <section className="mt-4 border-t border-slate-100 pt-4">
                    <h3 className="text-xs font-bold text-slate-800">Permissions recorded after this event</h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {permissionsRecorded.length ? permissionsRecorded.map((permission) => <span key={permission} className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-medium text-blue-800">{permission}</span>) : <span className="text-xs text-slate-500">No permissions assigned.</span>}
                    </div>
                  </section>
                )}
              </>
            ) : <p className="py-8 text-sm text-slate-500">Choose an event to inspect its actor, role, and access details.</p>}
          </aside>
        </div>
      </div>
    </div>
  );
}