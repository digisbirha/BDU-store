import { useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Filter,
  Info,
  Package,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  UserRound,
} from "lucide-react";

const initialLogs = [
  ["May 11, 2025 02:36 PM", "Admin", "Login", "Authentication", "User logged in successfully", "192.168.1.10", "Success"],
  ["May 11, 2025 02:28 PM", "Store Keeper", "Update", "Items", 'Updated item "Wireless Mouse"', "192.168.1.15", "Success"],
  ["May 11, 2025 02:15 PM", "Cashier", "Create", "Sales", "Created new sale INV-2025-000123", "192.168.1.21", "Success"],
  ["May 11, 2025 01:57 PM", "Procurement", "Approve", "Purchase", "Approved purchase request PR-00045", "192.168.1.30", "Success"],
  ["May 11, 2025 01:43 PM", "Finance", "Update", "Payments", "Updated payment to supplier SUP-0123", "192.168.1.40", "Success"],
  ["May 11, 2025 01:20 PM", "Store Keeper", "Delete", "Items", 'Deleted item "USB Cable"', "192.168.1.15", "Warning"],
  ["May 11, 2025 12:55 PM", "Admin", "Update", "Users", "Updated user role for cashier", "192.168.1.10", "Success"],
  ["May 11, 2025 12:40 PM", "Cashier", "Create", "Sales", "Created new return INV-RET-00012", "192.168.1.21", "Success"],
  ["May 11, 2025 12:22 PM", "Unknown User", "Failed Login", "Authentication", "Failed login attempt", "192.168.1.99", "Failed"],
  ["May 11, 2025 11:58 AM", "Finance", "Export", "Reports", "Exported stock valuation report", "192.168.1.40", "Success"],
];

const actionTone = {
  Login: "text-emerald-600",
  Create: "text-emerald-600",
  Update: "text-blue-600",
  Approve: "text-amber-600",
  Export: "text-cyan-600",
  Delete: "text-rose-600",
  "Failed Login": "text-rose-600",
};

const toDisplayLog = ([date, user, action, module, details, ipAddress, status]) => [date, user, action, module, module, details, ipAddress, status];
const toExportLog = ([date, user, action, , module, details, ipAddress, status]) => [date, user, action, module, details, ipAddress, status];

function StatusChip({ status }) {
  const tone = status === "Success" ? "bg-emerald-50 text-emerald-700" : status === "Warning" ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700";
  return <span className={`rounded px-2 py-1 text-[9px] font-bold ${tone}`}>{status}</span>;
}

function StatCard({ label, value, detail, Icon, tone }) {
  return <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start gap-3"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone}`}><Icon className="h-4 w-4" /></span><div><p className="text-[10px] font-bold text-slate-500">{label}</p><p className="mt-1 text-lg font-extrabold text-slate-800">{value}</p><p className="mt-1 text-[9px] text-slate-500">{detail}</p></div></div></div>;
}

export default function AuditLogsView() {
  const [logs, setLogs] = useState(initialLogs);
  const [selectedLog, setSelectedLog] = useState(toDisplayLog(initialLogs[0]));
  const [query, setQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState("All Modules");
  const [actionFilter, setActionFilter] = useState("All Actions");
  const [userFilter, setUserFilter] = useState("All Users");
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const allFilteredLogs = logs.filter((log) => {
    const searchable = log.join(" ").toLowerCase();
    return searchable.includes(query.toLowerCase()) && (moduleFilter === "All Modules" || log[3] === moduleFilter) && (actionFilter === "All Actions" || log[2] === actionFilter) && (userFilter === "All Users" || log[1] === userFilter);
  }).map(toDisplayLog);
  const pageCount = Math.max(1, Math.ceil(allFilteredLogs.length / pageSize));
  const filteredLogs = allFilteredLogs.slice((page - 1) * pageSize, page * pageSize);

  const exportLogs = () => {
    const csv = ["Date & Time,User,Action,Module,Details,IP Address,Status", ...filteredLogs.map((log) => toExportLog(log).map((value) => `"${value.replaceAll('"', '""')}"`).join(","))].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "bdu-smart-store-audit-logs.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const clearLogs = () => {
    setLogs([]);
    setSelectedLog(null);
  };

  const resetFilters = () => {
    setQuery("");
    setModuleFilter("All Modules");
    setActionFilter("All Actions");
    setUserFilter("All Users");
    setPage(1);
  };

  return <div className="min-h-[calc(100vh-72px)] bg-[#f7faff] p-4 sm:p-5 lg:p-7">
    <div className="mb-5"><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold text-slate-400"><span>Dashboard</span><span>›</span><span>System Settings</span><span>›</span><span className="text-blue-600">Audit Logs</span></div><h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Audit Logs</h1><p className="mt-1 text-xs text-slate-500">Track and review important activities performed in the system.</p></div>
    <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><StatCard label="Total Activities" value="2,458" detail="All time logs" Icon={FileText} tone="bg-indigo-50 text-indigo-600" /><StatCard label="Today's Activities" value="89" detail="May 11, 2025" Icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" /><StatCard label="Unique Users" value="18" detail="Active users" Icon={UserRound} tone="bg-amber-50 text-amber-600" /><StatCard label="Modules Accessed" value="12" detail="System modules" Icon={Package} tone="bg-blue-50 text-blue-600" /><StatCard label="Failed Attempts" value="7" detail="Unauthorized actions" Icon={ShieldAlert} tone="bg-rose-50 text-rose-600" /></div>
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-sm"><label className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search by user, action, module, or details..." className="h-8 w-full rounded-md border border-slate-200 pl-9 pr-3 text-[10px] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label><div className="flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-[10px] text-slate-600"><CalendarDays className="h-3.5 w-3.5" />May 4, 2025 - May 11, 2025</div>{[["module", moduleFilter, setModuleFilter, ["All Modules", "Authentication", "Items", "Sales", "Purchase", "Payments", "Users", "Reports"]], ["action", actionFilter, setActionFilter, ["All Actions", "Login", "Update", "Create", "Approve", "Delete", "Export", "Failed Login"]], ["user", userFilter, setUserFilter, ["All Users", "Admin", "Store Keeper", "Cashier", "Procurement", "Finance", "Unknown User"]]].map(([key, value, setter, options]) => <select key={key} value={value} onChange={(event) => { setter(event.target.value); setPage(1); }} className="h-8 rounded-md border border-slate-200 bg-white px-2 text-[10px] text-slate-600 outline-none focus:border-blue-500"><option>{options[0]}</option>{options.slice(1).map((option) => <option key={option}>{option}</option>)}</select>)}<button type="button" onClick={resetFilters} className="flex h-8 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-[10px] font-bold text-slate-600 hover:bg-slate-50"><Filter className="h-3.5 w-3.5" />Filters</button><button type="button" onClick={exportLogs} className="flex h-8 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-[10px] font-bold text-slate-600 hover:bg-slate-50"><Download className="h-3.5 w-3.5" />Export</button></div>
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_190px]"><section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-[9px]"><thead className="bg-slate-50 text-slate-600"><tr>{["#", "Date & Time", "User", "Action", "Module", "Details", "IP Address", "Status"].map((heading) => <th key={heading} className="px-3 py-3 font-extrabold">{heading}</th>)}</tr></thead><tbody>{filteredLogs.map((log, index) => <tr key={`${log[0]}-${log[1]}`} onClick={() => setSelectedLog(log)} className={`cursor-pointer border-t border-slate-100 hover:bg-blue-50/50 ${selectedLog === log ? "bg-blue-50/70" : ""}`}><td className="px-3 py-3 text-slate-400">{index + 1}</td><td className="whitespace-nowrap px-3 py-3 font-semibold text-slate-600">{log[0]}</td><td className="px-3 py-3 font-bold text-slate-700">{log[1]}</td><td className={`px-3 py-3 font-bold ${actionTone[log[2]] || "text-slate-600"}`}><span className="mr-1">●</span>{log[2]}</td><td className="px-3 py-3 text-slate-600">{log[4]}</td><td className="max-w-[220px] px-3 py-3 text-slate-600">{log[5]}</td><td className="px-3 py-3 text-slate-500">{log[6]}</td><td className="px-3 py-3"><StatusChip status={log[7]} /></td></tr>)}</tbody></table></div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>Showing {filteredLogs.length} of 2,458 entries</span><div className="flex items-center gap-1"><button type="button" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded border border-slate-200 p-1.5 disabled:opacity-40"><ChevronLeft className="h-3 w-3" /></button><span className="rounded bg-blue-600 px-2 py-1 font-bold text-white">{page}</span><button type="button" onClick={() => setPage((value) => value + 1)} className="rounded border border-slate-200 p-1.5"><ChevronRight className="h-3 w-3" /></button><select className="ml-2 rounded border border-slate-200 px-2 py-1 text-[10px]"><option>10 / page</option><option>25 / page</option><option>50 / page</option></select></div></div></section><aside className="space-y-4">{selectedLog ? <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><h2 className="mb-4 flex items-center gap-2 text-xs font-extrabold text-slate-800"><Info className="h-4 w-4 text-blue-600" />Activity Details</h2>{[["Action", selectedLog[2]], ["User", selectedLog[1]], ["Module", selectedLog[4]], ["Date & Time", selectedLog[0]], ["IP Address", selectedLog[6]], ["Status", selectedLog[7]], ["Details", selectedLog[5]]].map(([label, value]) => <div key={label} className="grid grid-cols-[68px_1fr] gap-2 border-b border-slate-100 py-2 text-[9px] last:border-0"><span className="font-bold text-slate-700">{label}:</span><span className={label === "Status" ? "font-bold text-emerald-600" : "break-words text-slate-600"}>{value}</span></div>)}</section> : <section className="rounded-lg border border-slate-200 bg-white p-5 text-center text-[10px] text-slate-500 shadow-sm">No activity selected.</section>}<section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><h2 className="mb-3 flex items-center gap-2 text-xs font-extrabold text-slate-800"><FileText className="h-4 w-4 text-blue-600" />Status Legend</h2>{[["Success", "Action completed successfully", "bg-emerald-500"], ["Warning", "Action completed with warnings", "bg-amber-500"], ["Failed", "Action failed or was blocked", "bg-rose-500"], ["Info", "Informational activity", "bg-blue-500"]].map(([label, detail, tone]) => <div key={label} className="mb-3 last:mb-0"><p className="flex items-center gap-2 text-[9px] font-bold text-slate-700"><span className={`h-1.5 w-1.5 rounded-full ${tone}`} />{label}</p><p className="pl-3.5 text-[8px] text-slate-500">{detail}</p></div>)}</section></aside></div>
    <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={clearLogs} className="flex items-center gap-1.5 rounded-md border border-rose-200 bg-white px-3 py-2 text-[10px] font-bold text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" />Clear Logs</button><button type="button" onClick={() => setLogs(initialLogs)} className="flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-2 text-[10px] font-bold text-white hover:bg-blue-700"><RefreshCw className="h-3.5 w-3.5" />Refresh Logs</button></div>
  </div>;
}
