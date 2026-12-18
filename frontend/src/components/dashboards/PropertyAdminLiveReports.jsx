import { useEffect, useMemo, useState } from "react";
import { Download, FileSpreadsheet, Package, RefreshCw, ShieldAlert } from "lucide-react";
import { DEPARTMENTS } from "../../utils/constants";
import reportService from "../../services/reportService";

const csvCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
const displayDate = (value) => value ? new Date(value).toLocaleDateString() : "";
const getItemName = (entry) => entry.item?.name || entry.item?.code || "Unknown item";

const datasets = {
  Inventory: {
    records: (data) => data?.stockStatus || [],
    columns: [
      ["Item", getItemName],
      ["Code", (entry) => entry.item?.code],
      ["On hand", (entry) => entry.quantityOnHand],
      ["Reorder level", (entry) => entry.reorderLevel],
      ["Unit", (entry) => entry.item?.unit],
      ["Category", (entry) => entry.item?.category?.name || entry.item?.category],
    ],
  },
  "Low Stock": {
    records: (data) => data?.lowStock || [],
    columns: [
      ["Item", getItemName],
      ["Code", (entry) => entry.item?.code],
      ["On hand", (entry) => entry.quantityOnHand],
      ["Reorder level", (entry) => entry.reorderLevel],
    ],
  },
  Requests: {
    records: (data) => data?.requests || [],
    columns: [
      ["Request", (entry) => entry.requestCode || entry.requestTitle],
      ["Department", (entry) => entry.department],
      ["Status", (entry) => entry.status],
      ["Requested", (entry) => displayDate(entry.requestDate)],
      ["Items", (entry) => entry.items?.length || 0],
    ],
  },
  Transactions: {
    records: (data) => data?.transactions || [],
    columns: [
      ["Transaction", (entry) => entry.transactionNumber || entry.documentNumber],
      ["Item", getItemName],
      ["Type", (entry) => entry.transactionType],
      ["Quantity", (entry) => entry.quantity],
      ["Department", (entry) => entry.department],
      ["Date", (entry) => displayDate(entry.transactionDate)],
    ],
  },
  Assets: {
    records: (data) => data?.assets || [],
    columns: [
      ["Asset tag", (entry) => entry.assetTag],
      ["Item", getItemName],
      ["Status", (entry) => entry.status],
      ["Condition", (entry) => entry.condition],
      ["Department", (entry) => entry.department],
    ],
  },
  "Lost Assets": {
    records: (data) => data?.lostAssets || [],
    columns: [
      ["Asset tag", (entry) => entry.assetTag || entry.asset?.assetTag],
      ["Status", (entry) => entry.status],
      ["Department", (entry) => entry.department],
      ["Reported", (entry) => displayDate(entry.reportedAt)],
      ["Reason", (entry) => entry.reason],
    ],
  },
  "Audit Activity": {
    records: (data) => data?.activity || [],
    columns: [
      ["Date", (entry) => displayDate(entry.createdAt)],
      ["User", (entry) => entry.actor?.name],
      ["Role", (entry) => entry.actorRole],
      ["Area", (entry) => entry.entity],
      ["Action", (entry) => entry.action],
    ],
  },
};

export default function PropertyAdminLiveReports() {
  const [reportType, setReportType] = useState("Inventory");
  const [department, setDepartment] = useState("");
  const [category, setCategory] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const loadReport = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        department: department || undefined,
        category: category || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      };
      const response = await reportService.summary(params);
      setReportData(response.data?.data || null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load current report data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    reportService.summary({
      department: department || undefined,
      category: category || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    }).then((response) => {
      if (active) setReportData(response.data?.data || null);
    }).catch((requestError) => {
      if (active) setError(requestError.response?.data?.message || "Unable to load current report data.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [department, category, startDate, endDate]);

  const currentDataset = datasets[reportType];
  const records = currentDataset.records(reportData);
  const filteredRecords = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return records;
    return records.filter((record) => currentDataset.columns.some(([, getValue]) => String(getValue(record) ?? "").toLowerCase().includes(term)));
  }, [records, currentDataset, search]);
  const pageCount = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageRecords = filteredRecords.slice((safePage - 1) * pageSize, safePage * pageSize);
  const categoryCounts = useMemo(() => {
    const counts = new Map();
    for (const entry of reportData?.stockStatus || []) {
      const label = entry.item?.category?.name || entry.item?.category || "Uncategorized";
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [reportData]);
  const categoryOptions = useMemo(() => [...new Set((reportData?.stockStatus || []).map((entry) => entry.item?.category?.name || entry.item?.category).filter(Boolean))].sort(), [reportData]);
  const monthly = reportData?.monthly || { requests: [], transactions: [] };
  const monthLabels = [...new Set([...(monthly.requests || []).map((entry) => entry._id), ...(monthly.transactions || []).map((entry) => entry._id)])].sort().slice(-6);
  const maxMonthly = Math.max(1, ...(monthly.requests || []).map((entry) => entry.count || 0), ...(monthly.transactions || []).map((entry) => entry.quantity || 0));
  const summary = reportData?.summary || {};

  const exportCsv = () => {
    if (!filteredRecords.length) {
      setError("There are no rows in this report to export.");
      return;
    }
    const content = [
      currentDataset.columns.map(([heading]) => heading),
      ...filteredRecords.map((record) => currentDataset.columns.map(([, getValue]) => getValue(record))),
    ].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `property-admin-${reportType.toLowerCase().replaceAll(" ", "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    const reportFiltersChanged = Boolean(department || category || startDate || endDate);
    if (reportFiltersChanged) setLoading(true);
    setError("");
    setDepartment("");
    setCategory("");
    setStartDate("");
    setEndDate("");
    setSearch("");
    setReportType("Inventory");
    setPage(1);
    if (!reportFiltersChanged) void loadReport();
  };
  const setServerFilter = (setter) => (event) => {
    setLoading(true);
    setError("");
    setPage(1);
    setter(event.target.value);
  };

  return <div className="w-full max-w-none space-y-5 p-5 lg:p-8">
    <header>
      <p className="text-xs font-bold text-emerald-700">Dashboard <span className="px-1 text-slate-400">›</span> Reports</p>
      <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">Operational Reports</h2>
      <p className="mt-1 text-sm text-slate-500">Live inventory, request, transaction, asset, and activity data. Export applies the selected report and filters.</p>
    </header>
    {error && <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><span>{error}</span><button type="button" onClick={loadReport} className="font-bold underline">Retry</button></div>}
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <Metric title="Inventory items" value={reportData?.stockStatus?.length ?? 0} icon={Package} loading={loading} />
      <Metric title="Requests" value={summary.requestCount ?? 0} icon={FileSpreadsheet} loading={loading} />
      <Metric title="Transactions" value={summary.transactionCount ?? 0} icon={Download} loading={loading} />
      <Metric title="Low stock" value={summary.lowStockCount ?? 0} icon={ShieldAlert} loading={loading} />
      <Metric title="Quantity issued" value={summary.issuedQuantity ?? 0} icon={Package} loading={loading} />
    </section>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-bold text-slate-700">Report dataset<select value={reportType} onChange={(event) => { setReportType(event.target.value); setPage(1); }} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">{Object.keys(datasets).map((type) => <option key={type}>{type}</option>)}</select></label>
        <label className="text-xs font-bold text-slate-700">Department<select value={department} onChange={setServerFilter(setDepartment)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="">All departments</option>{DEPARTMENTS.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="text-xs font-bold text-slate-700">Category<select value={category} onChange={setServerFilter(setCategory)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="">All categories</option>{categoryOptions.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="text-xs font-bold text-slate-700">Search this dataset<input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search rows..." className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label>
        <label className="text-xs font-bold text-slate-700">From<input type="date" value={startDate} onChange={setServerFilter(setStartDate)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label>
        <label className="text-xs font-bold text-slate-700">To<input type="date" min={startDate || undefined} value={endDate} onChange={setServerFilter(setEndDate)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></label>
        <button type="button" onClick={loadReport} disabled={loading} className="inline-flex items-end justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"><RefreshCw className="h-4 w-4" />{loading ? "Refreshing..." : "Refresh report"}</button>
        <button type="button" onClick={resetFilters} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700">Reset filters</button>
      </div>
    </section>
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="text-xs font-extrabold">Monthly requests and transaction quantities</h3>
        {monthLabels.length ? <div className="mt-4 flex h-40 items-end gap-3 border-b border-l border-slate-200 px-3">{monthLabels.map((month) => {
          const requestValue = monthly.requests?.find((entry) => entry._id === month)?.count || 0;
          const transactionValue = monthly.transactions?.find((entry) => entry._id === month)?.quantity || 0;
          return <div key={month} className="relative flex h-full flex-1 items-end justify-center gap-1"><div title={`${requestValue} requests`} className="w-4 rounded-t bg-emerald-500" style={{ height: `${Math.max(3, requestValue / maxMonthly * 100)}%` }} /><div title={`${transactionValue} transaction quantity`} className="w-4 rounded-t bg-blue-500" style={{ height: `${Math.max(3, transactionValue / maxMonthly * 100)}%` }} /><span className="absolute -bottom-5 text-[8px] text-slate-500">{month}</span></div>;
        })}</div> : <p className="mt-4 rounded bg-slate-50 p-5 text-center text-xs text-slate-500">No monthly activity in the current result.</p>}
        <div className="mt-3 flex justify-center gap-4 text-xs"><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />Requests</span><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-blue-500" />Transaction quantity</span></div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="text-xs font-extrabold">Inventory items by category</h3>
        {categoryCounts.length ? <div className="mt-4 space-y-3">{categoryCounts.map(([name, count]) => <div key={name}><div className="flex justify-between text-xs"><span>{name}</span><b>{count}</b></div><div className="mt-1 h-2 rounded bg-slate-100"><div className="h-2 rounded bg-emerald-600" style={{ width: `${Math.max(4, count / Math.max(...categoryCounts.map((entry) => entry[1])) * 100)}%` }} /></div></div>)}</div> : <p className="mt-4 rounded bg-slate-50 p-5 text-center text-xs text-slate-500">No category data is available.</p>}
      </div>
    </section>
    <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 p-4"><div><h3 className="text-base font-extrabold">{reportType} report data</h3><p className="mt-1 text-xs text-slate-500">{filteredRecords.length} matching rows</p></div><button type="button" onClick={exportCsv} disabled={loading || !filteredRecords.length} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 disabled:opacity-50"><Download className="h-4 w-4" />Export CSV</button></div>
      <table className="w-full min-w-[900px] text-left text-xs"><thead className="bg-slate-50"><tr>{currentDataset.columns.map(([heading]) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>
        {loading ? <tr><td colSpan={currentDataset.columns.length} className="px-3 py-8 text-center text-slate-500">Loading live report data...</td></tr> : pageRecords.map((record, index) => <tr key={record._id || record.requestCode || record.transactionNumber || index} className="border-t border-slate-100">{currentDataset.columns.map(([heading, getValue]) => <td key={heading} className="max-w-[280px] truncate px-3 py-3">{getValue(record) ?? "—"}</td>)}</tr>)}
        {!loading && !error && !pageRecords.length && <tr><td colSpan={currentDataset.columns.length} className="px-3 py-8 text-center text-slate-500">No rows match this report.</td></tr>}
      </tbody></table>
      <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500"><span>Showing {filteredRecords.length ? (safePage - 1) * pageSize + 1 : 0}–{Math.min(safePage * pageSize, filteredRecords.length)} of {filteredRecords.length}</span><div className="flex items-center gap-2"><button type="button" disabled={safePage === 1 || loading} onClick={() => setPage((current) => current - 1)} className="rounded border border-slate-200 px-3 py-2 disabled:opacity-40">Previous</button><span>Page {safePage} of {pageCount}</span><button type="button" disabled={safePage >= pageCount || loading} onClick={() => setPage((current) => current + 1)} className="rounded border border-slate-200 px-3 py-2 disabled:opacity-40">Next</button></div></div>
    </section>
  </div>;
}

function Metric({ title, value, icon: Icon, loading }) {
  return <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><span className="rounded-lg bg-emerald-50 p-2 text-emerald-700"><Icon className="h-4 w-4" /></span><div><p className="text-[10px] font-bold text-slate-500">{title}</p><p className="text-lg font-extrabold text-slate-800">{loading ? "…" : Number(value).toLocaleString()}</p></div></div>;
}
