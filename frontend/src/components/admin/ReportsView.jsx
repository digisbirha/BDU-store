import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, CalendarDays, CheckCircle2, ClipboardList, Filter, Package, RefreshCw, ShieldCheck, UsersRound } from 'lucide-react';
import reportService from '../../services/reportService';
import { DEPARTMENTS } from '../../utils/constants';

const reportCards = [
  ['Stock Status Report', Package, 'bg-blue-50 text-blue-600'],
  ['Request Status Report', ClipboardList, 'bg-emerald-50 text-emerald-600'],
  ['Issue & Transaction Report', BarChart3, 'bg-amber-50 text-amber-600'],
  ['Low Stock Alert', ShieldCheck, 'bg-rose-50 text-rose-600'],
  ['Asset Report', Package, 'bg-cyan-50 text-cyan-600'],
  ['Lost Asset Report', ShieldCheck, 'bg-orange-50 text-orange-600'],
  ['User Activity Log', UsersRound, 'bg-violet-50 text-violet-600'],
  ['Monthly / Periodic Summary', CalendarDays, 'bg-cyan-50 text-cyan-600'],
];

const formatNumber = (value) => Number(value || 0).toLocaleString();
const EmptyState = ({ message }) => <div className="py-10 text-center text-xs text-slate-500">{message || 'No records match these filters.'}</div>;

function SummaryCard({ label, value, unit, Icon, tone }) {
  return <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start gap-3"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tone}`}><Icon className="h-5 w-5" /></span><div><p className="text-[10px] font-bold text-slate-500">{label}</p><p className="mt-1 text-base font-extrabold text-slate-800">{formatNumber(value)}</p><p className="text-[9px] font-semibold text-slate-500">{unit}</p></div></div></div>;
}

function ActivityChart({ rows }) {
  if (!rows.length) return <EmptyState message="No monthly request activity for this period." />;
  const max = Math.max(...rows.map((row) => row.count), 1);
  return <div className="mt-4 space-y-3">{rows.map((row) => <div key={row._id} className="grid grid-cols-[70px_1fr_40px] items-center gap-2 text-[10px]"><span className="text-slate-500">{row._id}</span><div className="h-5 rounded bg-slate-100"><div className="h-5 rounded bg-blue-500" style={{ width: `${Math.max((row.count / max) * 100, 3)}%` }} /></div><b className="text-right text-slate-700">{row.count}</b></div>)}</div>;
}

export default function ReportsView() {
  const [reportType, setReportType] = useState(reportCards[0][0]);
  const [department, setDepartment] = useState('');
  const [category, setCategory] = useState('');
  const [item, setItem] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await reportService.summary({ department: department || undefined, category: category || undefined, item: item || undefined, status: status || undefined, startDate: startDate || undefined, endDate: endDate || undefined });
      setReport(response.data.data);
    } catch (requestError) {
      setReport(null);
      setError(requestError.response?.data?.message || 'Unable to load report data.');
    } finally { setLoading(false); }
  }, [category, department, endDate, item, startDate, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadReport(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadReport]);

  const selectedStock = useMemo(() => reportType === 'Low Stock Alert' ? report?.lowStock || [] : report?.stockStatus || [], [report, reportType]);
  const statusRows = Object.entries(report?.requestStatus || {});
  const isRequestReport = reportType === 'Request Status Report';
  const allDisplayRows = isRequestReport ? report?.requests || [] : reportType === 'Stock Status Report' || reportType === 'Low Stock Alert' ? selectedStock : reportType === 'Asset Report' ? report?.assets || [] : reportType === 'Lost Asset Report' ? report?.lostAssets || [] : reportType === 'User Activity Log' ? report?.activity || [] : report?.transactions || [];
  const pageCount = Math.max(1, Math.ceil(allDisplayRows.length / pageSize));
  const displayRows = allDisplayRows.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => { setPage(1); }, [reportType, department, category, item, status, startDate, endDate]);
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);
  const isStockReport = reportType === 'Stock Status Report' || reportType === 'Low Stock Alert';
  const isActivityReport = reportType === 'User Activity Log';
  const exportReport = () => {
    if (!report) return;
    const rows = isRequestReport ? allDisplayRows.map((row) => [row.requestCode, row.department, row.status, row.requestDate]) : isStockReport ? allDisplayRows.map((row) => [row.item?.code, row.item?.name, row.quantityOnHand, row.reorderLevel, row.status || '']) : reportType === 'Asset Report' ? allDisplayRows.map((row) => [row.assetTag, row.item?.name, row.status, row.department, row.condition]) : reportType === 'Lost Asset Report' ? allDisplayRows.map((row) => [row.assetTag, row.assignedEmployee?.name, row.department, row.status, row.outcome, row.reportedAt]) : allDisplayRows.map((row) => [row.transactionNumber || row.action, row.item?.name || row.actor?.name || '', row.transactionType || row.entity || '', row.quantity || row.description || '', row.transactionDate || row.createdAt || '']);
    const csv = [['Reference', 'Name', 'Type/Status', 'Quantity/Details', 'Date'], ...rows].map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = 'bdu-report.csv'; link.click(); URL.revokeObjectURL(url);
  };

  return <div className="min-h-[calc(100vh-72px)] bg-[#f7faff] p-4 sm:p-5 lg:p-7"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold text-slate-400"><span>Dashboard</span><span>›</span><span className="text-blue-600">Reports</span></div><h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Reports</h1><p className="mt-1 text-xs text-slate-500">Live operational reporting from MongoDB.</p></div><button type="button" onClick={() => void loadReport()} className="flex items-center gap-1.5 rounded-md border border-blue-300 px-4 py-2 text-[10px] font-bold text-blue-700 hover:bg-blue-50"><RefreshCw className="h-3.5 w-3.5" />Refresh</button></div>
    <div className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><label className="min-w-[170px] flex-1 text-[10px] font-bold text-slate-700">Report Type<select value={reportType} onChange={(event) => setReportType(event.target.value)} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-[10px]">{reportCards.map(([name]) => <option key={name}>{name}</option>)}</select></label><label className="min-w-[140px] flex-1 text-[10px] font-bold text-slate-700">From<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-3 text-[10px]" /></label><label className="min-w-[140px] flex-1 text-[10px] font-bold text-slate-700">To<input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-3 text-[10px]" /></label><label className="min-w-[180px] flex-1 text-[10px] font-bold text-slate-700">Department<select value={department} onChange={(event) => setDepartment(event.target.value)} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-[10px]"><option value="">All departments</option>{DEPARTMENTS.map((value) => <option key={value} value={value}>{value}</option>)}</select></label><label className="min-w-[150px] flex-1 text-[10px] font-bold text-slate-700">Category<input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Category ID" className="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-3 text-[10px]" /></label><label className="min-w-[150px] flex-1 text-[10px] font-bold text-slate-700">Item<input value={item} onChange={(event) => setItem(event.target.value)} placeholder="Item ID" className="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-3 text-[10px]" /></label><label className="min-w-[140px] flex-1 text-[10px] font-bold text-slate-700">Status<input value={status} onChange={(event) => setStatus(event.target.value)} placeholder="Any status" className="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-3 text-[10px]" /></label><button type="button" onClick={() => void loadReport()} className="flex h-9 items-center gap-1.5 rounded-md bg-blue-600 px-4 text-[10px] font-bold text-white hover:bg-blue-700"><Filter className="h-3.5 w-3.5" />Generate</button><button type="button" onClick={exportReport} disabled={!report} className="flex h-9 items-center gap-1.5 rounded-md border border-blue-300 px-4 text-[10px] font-bold text-blue-700 disabled:opacity-40">Export</button><button type="button" onClick={() => window.print()} disabled={!report} className="flex h-9 items-center gap-1.5 rounded-md border border-slate-300 px-4 text-[10px] font-bold text-slate-700 disabled:opacity-40">Print</button></div>
    {error && <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">{error}</div>}
    {loading ? <div className="rounded-lg border border-slate-200 bg-white py-20 text-center text-xs text-slate-500">Loading live report data...</div> : report ? <><div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><SummaryCard label="Requests Tracked" value={report.summary.requestCount} unit="MongoDB requests" Icon={ClipboardList} tone="bg-blue-50 text-blue-600" /><SummaryCard label="Approved Requests" value={report.summary.approvedRequestCount} unit="Approved or authorized" Icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" /><SummaryCard label="Items Issued" value={report.summary.issued} unit="Issued quantities" Icon={Package} tone="bg-amber-50 text-amber-600" /><SummaryCard label="Low Stock Alerts" value={report.summary.lowStockCount} unit="At or below reorder" Icon={ShieldCheck} tone="bg-rose-50 text-rose-600" /><SummaryCard label="Transactions" value={report.summary.transactionCount} unit="Recorded movements" Icon={BarChart3} tone="bg-violet-50 text-violet-600" /></div><div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]"><section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><h2 className="text-xs font-extrabold text-slate-800">Monthly Request Activity</h2><ActivityChart rows={report.monthly?.requests || []} /></section><section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><h2 className="text-xs font-extrabold text-slate-800">Request Status</h2>{statusRows.length ? <div className="mt-4 space-y-2">{statusRows.map(([status, count]) => <div key={status} className="flex items-center justify-between border-b border-slate-100 py-2 text-[10px]"><span className="capitalize text-slate-600">{status.replaceAll('_', ' ')}</span><b className="text-slate-800">{count}</b></div>)}</div> : <EmptyState />}</section></div><section className="mt-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><h2 className="text-xs font-extrabold text-slate-800">{reportType}</h2><span className="text-[10px] text-slate-500">{formatNumber(displayRows.length)} records</span></div>{displayRows.length ? <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-[10px]"><thead className="border-b border-slate-100 text-slate-500"><tr>{(isActivityReport ? ['Action', 'Actor', 'Role', 'Department', 'Date'] : isRequestReport ? ['Request', 'Department', 'Status', 'Approved', 'Issued'] : isStockReport ? ['Item', 'Code', 'Current', 'Reorder', 'Status'] : ['Item', 'Type', 'Quantity', 'Department', 'Date']).map((heading) => <th key={heading} className="px-2 py-2 font-extrabold">{heading}</th>)}</tr></thead><tbody>{displayRows.slice(0, 100).map((row, index) => <tr key={row._id || `${row.action}-${index}`} className="border-b border-slate-100"><td className="px-2 py-2 font-semibold">{isActivityReport ? row.action : isRequestReport ? row.requestCode : isStockReport ? row.item?.name : row.item?.name || row.transactionNumber || row.type}</td><td className="px-2 py-2 text-slate-600">{isActivityReport ? row.actor?.name || 'System' : isRequestReport ? row.department : isStockReport ? row.item?.code : row.transactionType}</td><td className="px-2 py-2 text-slate-600">{isActivityReport ? row.actorRole || '-' : isRequestReport ? row.status : isStockReport ? row.quantityOnHand : formatNumber(row.quantity)}</td><td className="px-2 py-2 text-slate-600">{isActivityReport ? row.actorDepartment || '-' : isRequestReport ? formatNumber(row.items?.reduce((sum, line) => sum + (line.approvedQuantity || 0), 0)) : isStockReport ? row.reorderLevel : row.department || '-'}</td><td className="px-2 py-2 text-slate-600">{isRequestReport ? formatNumber(row.items?.reduce((sum, line) => sum + (line.issuedQuantity || 0), 0)) : isStockReport ? (row.quantityOnHand <= row.reorderLevel ? 'Low' : 'OK') : new Date(row.createdAt || row.transactionDate).toLocaleString()}</td></tr>)}</tbody></table></div> : <EmptyState message="No report records match the selected filters." />}</section></> : <div className="rounded-lg border border-slate-200 bg-white"><EmptyState message="No report data is available." /></div>}
    {report && pageCount > 1 && <div className="mt-4 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 text-[10px] text-slate-500"><span>Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, allDisplayRows.length)} of {allDisplayRows.length} records</span><div className="flex items-center gap-2"><button type="button" aria-label="Previous report page" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded border border-slate-200 px-2 py-1 font-bold disabled:opacity-40">Previous</button><span className="font-bold">Page {page} of {pageCount}</span><button type="button" aria-label="Next report page" disabled={page === pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="rounded border border-slate-200 px-2 py-1 font-bold disabled:opacity-40">Next</button></div></div>}
  </div>;
}
