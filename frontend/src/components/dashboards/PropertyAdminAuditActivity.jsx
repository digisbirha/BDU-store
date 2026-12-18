import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Download, FileSpreadsheet, Package, RefreshCw, Search, Users, X } from "lucide-react";
import reportService from "../../services/reportService";

const EMPTY_RANGE = { startDate: "", endDate: "" };
const formatDate = (value) => value ? new Date(value).toLocaleString() : "Date unavailable";
const csvCell = (value) => {
  const text = String(value ?? "");
  const safeText = /^[\t\r ]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
};

export default function PropertyAdminAuditActivity() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [appliedDateRange, setAppliedDateRange] = useState(EMPTY_RANGE);
  const [draftDateRange, setDraftDateRange] = useState(EMPTY_RANGE);
  const [rangeError, setRangeError] = useState("");
  const [query, setQuery] = useState("");
  const [module, setModule] = useState("All");
  const [action, setAction] = useState("All");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    let active = true;
    const params = {
      startDate: appliedDateRange.startDate || undefined,
      endDate: appliedDateRange.endDate || undefined,
    };
    reportService.summary(params)
      .then((response) => {
        if (active) {
          setActivities(response.data?.data?.activity || []);
          setPage(1);
        }
      })
      .catch((requestError) => {
        if (active) {
          setActivities([]);
          setError(requestError);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [appliedDateRange, refreshVersion]);

  const modules = useMemo(() => [...new Set(activities.map((entry) => entry.entity).filter(Boolean))].sort(), [activities]);
  const actions = useMemo(() => [...new Set(activities.map((entry) => entry.action).filter(Boolean))].sort(), [activities]);
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return activities.filter((entry) => {
      const searchableFields = [
        entry.actor?.name,
        entry.actorRole,
        entry.actorDepartment,
        entry.entity,
        entry.action,
      ].filter(Boolean).join(" ").toLowerCase();
      return (!search || searchableFields.includes(search))
        && (module === "All" || entry.entity === module)
        && (action === "All" || entry.action === action);
    });
  }, [activities, query, module, action]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const actorCount = new Set(activities.map((entry) => entry.actor?._id || entry.actor?.name).filter(Boolean)).size;
  const dateScope = appliedDateRange.startDate && appliedDateRange.endDate
    ? `${appliedDateRange.startDate} to ${appliedDateRange.endDate}`
    : appliedDateRange.startDate
      ? `From ${appliedDateRange.startDate}`
      : appliedDateRange.endDate
        ? `Through ${appliedDateRange.endDate}`
        : "Latest activity";

  const exportCsv = () => {
    if (!filtered.length) return;
    const headings = ["Date & Time", "User", "Role", "Department", "Area", "Action"];
    const rows = filtered.map((entry) => [
      formatDate(entry.createdAt),
      entry.actor?.name || "Unknown",
      entry.actorRole || "",
      entry.actorDepartment || "",
      entry.entity || "",
      entry.action || "",
    ]);
    const content = [headings, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "property-admin-audit-activity.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const applyDateRange = (event) => {
    event.preventDefault();
    if (draftDateRange.startDate && draftDateRange.endDate && draftDateRange.startDate > draftDateRange.endDate) {
      setRangeError("Start date must be on or before the end date.");
      return;
    }
    setRangeError("");
    setPage(1);
    setModule("All");
    setAction("All");
    setAppliedDateRange({ ...draftDateRange });
    refreshActivity();
  };

  const refreshActivity = () => {
    setLoading(true);
    setError(null);
    setRefreshVersion((current) => current + 1);
  };

  const resetFilters = () => {
    setQuery("");
    setModule("All");
    setAction("All");
    setDraftDateRange(EMPTY_RANGE);
    setRangeError("");
    setPage(1);
    setAppliedDateRange(EMPTY_RANGE);
    refreshActivity();
  };

  const errorMessage = error?.response?.data?.message || "Audit activity could not be loaded. Check your connection and retry.";

  return (
    <div className="w-full max-w-none space-y-5 p-5 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-emerald-700">Dashboard <span className="px-1 text-slate-400">›</span> Audit Activity</p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">Audit Logs</h2>
          <p className="mt-1 text-sm text-slate-500">Review recent account activity. Up to 100 matching events are available for the selected date range.</p>
        </div>
        <button
          type="button"
          onClick={refreshActivity}
          disabled={loading}
          aria-label={loading ? "Refreshing audit activity" : "Refresh audit activity"}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <Stat title="Events in scope" value={activities.length} icon={FileSpreadsheet} />
        <Stat title="Users involved" value={actorCount} icon={Users} />
        <Stat title="Areas represented" value={modules.length} icon={Package} />
      </section>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <form onSubmit={applyDateRange} className="grid gap-3 border-b border-slate-100 pb-4 sm:grid-cols-[minmax(160px,1fr)_minmax(160px,1fr)_auto_auto] sm:items-end">
          <label className="text-xs font-bold text-slate-700">
            From
            <span className="relative mt-1.5 block">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input type="date" value={draftDateRange.startDate} onChange={(event) => setDraftDateRange((range) => ({ ...range, startDate: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500" />
            </span>
          </label>
          <label className="text-xs font-bold text-slate-700">
            To
            <span className="relative mt-1.5 block">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input type="date" value={draftDateRange.endDate} onChange={(event) => setDraftDateRange((range) => ({ ...range, endDate: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500" />
            </span>
          </label>
          <button type="submit" disabled={loading} className="inline-flex items-center justify-center rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-50">Apply dates</button>
          <p className="text-xs text-slate-500 sm:pb-2">Current scope: <span className="font-semibold text-slate-700">{dateScope}</span></p>
        </form>

        <div className="grid gap-3 md:grid-cols-[minmax(200px,1fr)_180px_180px_auto]">
          <label className="text-xs font-bold text-slate-700">
            Search activity
            <span className="relative mt-1.5 block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="User, role, department, area, action..." className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500" />
            </span>
          </label>
          <label className="text-xs font-bold text-slate-700">Area
            <select value={module} onChange={(event) => { setModule(event.target.value); setPage(1); }} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
              <option>All</option>{modules.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold text-slate-700">Action
            <select value={action} onChange={(event) => { setAction(event.target.value); setPage(1); }} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
              <option>All</option>{actions.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button type="button" onClick={exportCsv} disabled={!filtered.length || loading} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">
              <Download className="h-3.5 w-3.5" />Export CSV
            </button>
            <button type="button" onClick={resetFilters} disabled={loading && !query && module === "All" && action === "All" && !draftDateRange.startDate && !draftDateRange.endDate} aria-label="Clear all audit filters" title="Clear all filters" className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 disabled:opacity-40">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        {rangeError && <p role="alert" className="text-xs font-semibold text-rose-700">{rangeError}</p>}
      </section>

      {error && <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><span>{errorMessage}</span>      <button type="button" onClick={refreshActivity} className="font-bold underline">Retry</button></div>}

      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 p-4">
          <div><h3 className="text-base font-extrabold">Activity feed</h3><p className="mt-1 text-xs text-slate-500">Newest events first · {dateScope}</p></div>
          <span className="whitespace-nowrap text-xs text-slate-500">{filtered.length} matching events</span>
        </div>
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead className="bg-slate-50"><tr>{["Date & Time", "User", "Role", "Department", "Area", "Action"].map((heading) => <th key={heading} className="px-3 py-3 font-bold text-slate-600">{heading}</th>)}</tr></thead>
          <tbody>
            {loading ? <tr><td colSpan="6" className="px-3 py-10 text-center text-slate-500"><span role="status" className="inline-flex items-center gap-2"><RefreshCw className="h-3.5 w-3.5 animate-spin" />Loading live activity...</span></td></tr>
              : pageRows.map((entry, index) => <tr key={`${entry._id || entry.createdAt}-${index}`} className="border-t border-slate-100 transition hover:bg-slate-50/70">
                <td className="whitespace-nowrap px-3 py-3 text-slate-600">{formatDate(entry.createdAt)}</td>
                <td className="px-3 py-3 font-semibold text-slate-800">{entry.actor?.name || "Unknown user"}</td>
                <td className="px-3 py-3 text-slate-600">{entry.actorRole || "Not recorded"}</td>
                <td className="px-3 py-3 text-slate-600">{entry.actorDepartment || "—"}</td>
                <td className="px-3 py-3 text-slate-600">{entry.entity || "Not recorded"}</td>
                <td className="px-3 py-3"><span className="inline-flex rounded-md bg-emerald-50 px-2 py-1 font-semibold text-emerald-800">{entry.action || "Not recorded"}</span></td>
              </tr>)}
            {!loading && !error && !pageRows.length && <tr><td colSpan="6" className="px-3 py-10 text-center"><p className="font-semibold text-slate-700">No activity matches these filters.</p><p className="mt-1 text-xs text-slate-500">Try changing the date range or clearing one or more filters.</p></td></tr>}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          <span>Showing {filtered.length ? (safePage - 1) * pageSize + 1 : 0}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length}</span>
          <div className="flex items-center gap-2">
            <button type="button" disabled={safePage === 1 || loading} onClick={() => setPage((current) => current - 1)} className="rounded border border-slate-200 px-2.5 py-1.5 font-semibold disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
            <span>Page {safePage} of {pageCount}</span>
            <button type="button" disabled={safePage >= pageCount || loading} onClick={() => setPage((current) => current + 1)} className="rounded border border-slate-200 px-2.5 py-1.5 font-semibold disabled:cursor-not-allowed disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}

function Stat({ title, value, icon: Icon }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <span className="rounded-lg bg-emerald-50 p-2 text-emerald-700"><Icon className="h-4 w-4" /></span>
      <div><p className="text-xs font-bold text-slate-500">{title}</p><p className="text-xl font-extrabold text-slate-800">{value}</p></div>
    </div>
  );
}
