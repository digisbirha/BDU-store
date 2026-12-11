import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, CalendarDays, CheckCircle2, ChevronDown, ClipboardCheck, ClipboardList,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleDollarSign, Eye, FileSpreadsheet, FileWarning, Filter, LayoutDashboard, LogOut, Menu, Package,
  PackageCheck, PackageOpen, Paperclip, Pencil, RotateCcw, Save, Search,
  Send, SlidersHorizontal, TriangleAlert, UserRound, Users, Warehouse, X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import useNotifications from '../../hooks/useNotifications';
import bduLogo from '../../assets/logo.png';
import SmartCopilotPanel from '../SmartCopilotPanel';
import api from '../../services/api';
import inventoryService from '../../services/inventoryService';
import notificationService from '../../services/notificationService';
import reportService from '../../services/reportService';
import downloadBlob from '../../utils/download';
import authService from '../../services/authService';
import StorekeeperNotificationsView from './StorekeeperNotificationsView';
import LowStockItemsWorkspace from './LowStockItemsWorkspace';
import InventoryAdjustmentWorkflow from '../../pages/InventoryAdjustmentWorkflow';
import MaterialReturnsPage from '../../pages/MaterialReturnsPage';
import MaterialLossReportsPage from '../../pages/MaterialLossReportsPage';
import ClerkProfileAvatar from '../dashboards/ClerkProfileAvatar';
import DashboardPagination from '../dashboards/DashboardPagination';
import { getStoredPhoto as getStoredProfilePhoto } from '../dashboards/clerkProfilePhoto';

const STOREKEEPER_PROFILE_PHOTO_KEY = 'storekeeperProfilePhoto';
const STOREKEEPER_PHOTO_UPDATED_EVENT = 'bdu:storekeeper-photo-updated';

const navItems = [
  ['Dashboard', LayoutDashboard], ['Assigned Requests', ClipboardList], ['Issue Items', PackageCheck],
  ['Receive Items', PackageOpen], ['Stock Management', Warehouse], ['Stock Edit Approvals', ClipboardCheck], ['Stock Count', ClipboardList],
  ['Low Stock Items', TriangleAlert], ['Inventory Overview', Package], ['Reports', FileSpreadsheet],
  ['Material Returns', RotateCcw], ['Loss Reports', FileWarning],
  ['Profile', UserRound], ['Notifications', Bell],
];
const formatDateTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

const statusLabel = (value) => value === 'assigned' || value === 'ready_for_issue' ? 'Pending' : value === 'partially_issued' ? 'In Progress' : value === 'completed' ? 'Completed' : value;

function StatCard({ title, value, subtitle, icon: Icon, tone }) {
  const iconBackground = tone.replace('text-', 'bg-').replace('600', '100');
  return <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="flex items-start justify-between gap-2">
      <div><p className={`text-xs font-bold ${tone}`}>{title}</p><p className="mt-2 text-3xl font-extrabold text-slate-900">{value}</p><p className="mt-2 text-[11px] text-slate-600">{subtitle}</p></div>
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconBackground} ${tone}`}><Icon className="h-6 w-6" /></div>
    </div>
  </div>;
}

function StorekeeperLifecycleWorkspace({ activeNav, displayName, onNavigate, onLogout }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigateTo = (label) => {
    setSidebarOpen(false);
    onNavigate(label);
  };
  return <div className="storekeeper-shell flex min-h-screen bg-[#f8fbff] text-slate-800">
    <aside className={`${sidebarOpen ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-40 w-48 shrink-0 flex-col bg-[#062b58] text-white lg:static lg:flex`}>
      <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4"><div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1"><img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" /></div><div><p className="text-[11px] font-bold">BDU Smart Store</p><p className="text-[10px] text-blue-100">Management System</p></div></div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5" aria-label="Storekeeper navigation">{navItems.map(([label, Icon]) => <button key={label} type="button" onClick={() => navigateTo(label)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${activeNav === label ? 'bg-[#1976df] text-white shadow-sm' : 'text-blue-50 hover:bg-white/10'}`}><Icon className="h-4 w-4 shrink-0" />{label}</button>)}</nav>
      <button type="button" onClick={onLogout} className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold text-white hover:text-blue-200"><LogOut className="h-4 w-4" />Logout</button>
    </aside>
    <button type="button" aria-label="Open sidebar" onClick={() => setSidebarOpen(true)} className="fixed left-4 top-5 z-30 rounded-lg border border-slate-200 bg-white p-2 shadow-sm lg:hidden"><Menu className="h-5 w-5" /></button>
    <main className="min-w-0 flex-1"><header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div><h1 className="text-xl font-extrabold text-[#102b50]">{activeNav}</h1><p className="text-[11px] text-slate-500">Welcome back, {displayName}!</p></div><span className="hidden text-[10px] text-slate-500 sm:block">Storekeeper workspace</span></header>{activeNav === 'Material Returns' ? <MaterialReturnsPage embedded /> : activeNav === 'Loss Reports' ? <MaterialLossReportsPage embedded /> : <InventoryAdjustmentWorkflow embedded />}<StorekeeperFooter /></main>
  </div>;
}

function Priority({ value }) {
  const tone = value === 'High' ? 'bg-red-100 text-red-600' : value === 'Medium' ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600';
  return <span className={`rounded px-2 py-1 text-[10px] font-bold ${tone}`}>{value}</span>;
}

function StockStatus({ value }) {
  return <span className={`rounded px-2 py-1 text-[10px] font-bold ${value === 'Good' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{value}</span>;
}

function IssueSummary({ issuedQuantity = 0, transactions = 0, inventoryCount = 0, lowStockCount = 0 }) {
  const metrics = [
    ['Transactions Recorded', String(transactions), PackageCheck, 'text-emerald-600'],
    ['Items Issued', String(issuedQuantity), Package, 'text-blue-600'],
    ['Inventory SKUs', String(inventoryCount), Users, 'text-purple-600'],
    ['Low Stock Alerts', String(lowStockCount), CalendarDays, 'text-amber-600'],
  ];
  return <div className="grid grid-cols-2 gap-3 text-center">{metrics.map(([label, value, Icon, tone]) => <div key={label} className="border-slate-100 p-2 even:border-l odd:border-r [&:nth-child(n+3)]:border-t"><Icon className={`mx-auto h-5 w-5 ${tone}`} /><strong className={`mt-1 block text-xl ${tone}`}>{value}</strong><span className="text-[10px] text-slate-500">{label}</span></div>)}</div>;
}

function StockDonut({ inventory = [], lowStock = [] }) {
  const total = inventory.length;
  const outOfStock = inventory.filter((entry) => entry.quantityOnHand === 0).length;
  const healthy = Math.max(total - lowStock.length, 0);
  const healthyPercent = total ? (healthy / total) * 100 : 0;
  const lowPercent = total ? (lowStock.length / total) * 100 : 0;
  return <div className="flex items-center gap-5"><div className="relative h-32 w-32 shrink-0 rounded-full" style={{ background: `conic-gradient(#2f9e52 0 ${healthyPercent}%, #f59e0b ${healthyPercent}% ${healthyPercent + lowPercent}%, #dc3545 ${healthyPercent + lowPercent}% 100%)` }}><div className="absolute inset-8 flex flex-col items-center justify-center rounded-full bg-white"><strong className="text-xl">{total}</strong><span className="text-[10px] text-slate-500">Total SKUs</span></div></div><div className="space-y-3 text-[10px]"><p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-emerald-600" />Healthy <b className="ml-2">{healthy}</b></p><p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />Low Stock <b className="ml-2">{lowStock.length}</b></p><p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-red-600" />Out of Stock <b className="ml-2">{outOfStock}</b></p></div></div>;
}

function DataTable({ headings, rows, children }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[430px] text-left text-[9px]"><thead className="bg-slate-50"><tr>{headings.map((heading) => <th key={heading} className="px-2 py-2 font-semibold">{heading}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row[0]} className="border-b border-slate-100 last:border-0">{children(row)}</tr>)}</tbody></table></div>;
}

export function AssignedRequestsView({ onCancel, requests = [] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [status, setStatus] = useState('All Statuses');
  const [notice, setNotice] = useState('');
  const filteredRequests = requests.filter((request) => `${request[0]} ${request[1]} ${request[2]}`.toLowerCase().includes(searchTerm.toLowerCase()) && (status === 'All Statuses' || request[6] === status));
    const statusTone = (value) => value === 'Pending' ? 'bg-amber-50 text-amber-700' : value === 'In Progress' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700';
  const priorityTone = (value) => value === 'High' ? 'bg-red-50 text-red-600' : value === 'Medium' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700';

  return <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-blue-700">Home / Assigned Requests</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Assigned Requests</h2><p className="text-[11px] text-slate-500">Review and process material requests assigned to you.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><X className="h-4 w-4" />Dashboard</button></div>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><StatCard title="Total Assigned" value={requests.length} subtitle="Requests in your queue" icon={ClipboardList} tone="text-blue-600" /><StatCard title="Pending" value={requests.filter((request) => statusLabel(request[6]) === 'Pending').length} subtitle="Awaiting processing" icon={CalendarDays} tone="text-amber-600" /><StatCard title="In Progress" value={requests.filter((request) => statusLabel(request[6]) === 'In Progress').length} subtitle="Partially issued" icon={CheckCircle2} tone="text-emerald-600" /><StatCard title="Completed" value={requests.filter((request) => statusLabel(request[6]) === 'Completed').length} subtitle="Completed requests" icon={PackageCheck} tone="text-purple-600" /></section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><h3 className="text-sm font-extrabold text-slate-800">Assigned Requests List</h3><div className="flex flex-wrap gap-2"><label className="relative"><span className="sr-only">Search requests</span><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search requests..." className="w-48 rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-[11px] outline-none focus:border-blue-500" /></label><select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>All Statuses</option><option>Pending</option><option>In Progress</option><option>Completed</option></select><input type="text" placeholder="Select Date Range" className="w-36 rounded-lg border border-slate-200 px-3 py-2 text-[11px]" /></div></div><div className="overflow-x-auto"><table className="w-full min-w-[950px] text-left text-[10px]"><thead className="bg-slate-50 text-slate-600"><tr>{['Request ID', 'Requested By', 'Department', 'Items', 'Requested Date', 'Required Date', 'Status', 'Priority', 'Action'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{filteredRequests.map((request) => <tr key={request[0]} className="border-t border-slate-100"><td className="px-3 py-3 font-semibold">{request[0]}</td><td className="px-3 py-3">{request[1]}</td><td className="px-3 py-3">{request[2]}</td><td className="px-3 py-3">{request[3]} Items</td><td className="px-3 py-3">{request[4]}</td><td className="px-3 py-3">{request[5]}</td><td className="px-3 py-3"><span className={`rounded px-2 py-1 text-[9px] font-bold ${statusTone(request[6])}`}>{request[6]}</span></td><td className="px-3 py-3"><span className={`rounded px-2 py-1 text-[9px] font-bold ${priorityTone(request[7])}`}>{request[7]}</span></td><td className="px-3 py-3"><button type="button" onClick={() => setNotice(`Smart request details opened for ${request[0]}.`)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50">View</button></td></tr>)}</tbody></table></div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>Showing 1 to {filteredRequests.length} of 15 entries</span><div className="flex items-center gap-1"><button type="button" className="rounded border border-slate-200 px-2 py-1" aria-label="Previous page">‹</button><button type="button" className="rounded bg-blue-600 px-2.5 py-1 font-bold text-white">1</button><button type="button" className="rounded border border-slate-200 px-2.5 py-1">2</button><button type="button" className="rounded border border-slate-200 px-2.5 py-1">3</button><button type="button" className="rounded border border-slate-200 px-2 py-1" aria-label="Next page">›</button></div></div></section>{notice && <p className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700">{notice}</p>}
  </div>;
}

function AssignedRequestsInteractiveView({ onCancel, onIssue, requests = [] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [status, setStatus] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const statusLabel = (value) => value === 'assigned' || value === 'ready_for_issue' ? 'Pending' : value === 'partially_issued' ? 'In Progress' : value === 'completed' ? 'Completed' : value;
  const filteredRequests = requests.filter((request) => {
    const matchesSearch = `${request[0]} ${request[1]} ${request[2]}`.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = status === 'All' || statusLabel(request[6]) === status;
    const matchesDate = !dateFilter || request[12]?.slice(0, 10) === dateFilter;
    return matchesSearch && matchesStatus && matchesDate;
  });
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleRequests = filteredRequests.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    const count = (value) => requests.filter((request) => statusLabel(request[6]) === value).length;
  const openIssue = (request) => { setSelectedRequest(null); onIssue(request[0]); };
  return <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-blue-700">Home / Assigned Requests</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Assigned Requests</h2><p className="text-[11px] text-slate-500">Review and process material requests assigned to you.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><X className="h-4 w-4" />Dashboard</button></div>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><StatCard title="Total Assigned" value={requests.length} subtitle="Requests in your queue" icon={ClipboardList} tone="text-blue-600" /><StatCard title="Pending" value={count('Pending')} subtitle="Awaiting processing" icon={CalendarDays} tone="text-amber-600" /><StatCard title="In Progress" value={count('In Progress')} subtitle="Partially issued" icon={CheckCircle2} tone="text-emerald-600" /><StatCard title="Completed" value={count('Completed')} subtitle="Completed requests" icon={PackageCheck} tone="text-purple-600" /></section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><h3 className="text-sm font-extrabold text-slate-800">Assigned Requests List</h3><div className="flex flex-wrap gap-2"><label className="relative"><span className="sr-only">Search requests</span><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search requests..." className="w-48 rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-[11px] outline-none focus:border-blue-500" /></label><select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option value="All">All Statuses</option><option>Pending</option><option>In Progress</option><option>Completed</option></select><input type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} aria-label="Filter by requested date" className="w-36 rounded-lg border border-slate-200 px-3 py-2 text-[11px]" /></div></div><div className="overflow-x-auto"><table className="w-full min-w-[950px] text-left text-[10px]"><thead className="bg-slate-50 text-slate-600"><tr>{['Request ID', 'Requested By', 'Department', 'Items', 'Requested Date', 'Required Date', 'Status', 'Priority', 'Action'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{visibleRequests.map((request) => <tr key={request[8]} className="border-t border-slate-100"><td className="px-3 py-3 font-semibold">{request[0]}</td><td className="px-3 py-3">{request[1]}</td><td className="px-3 py-3">{request[2]}</td><td className="px-3 py-3">{request[3]} Items</td><td className="px-3 py-3">{request[4]}</td><td className="px-3 py-3">{request[5]}</td><td className="px-3 py-3"><span className="rounded bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-700">{statusLabel(request[6])}</span></td><td className="px-3 py-3"><Priority value={request[7]} /></td><td className="px-3 py-3"><div className="flex items-center gap-2"><button type="button" onClick={() => setSelectedRequest(request)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50">View</button><button type="button" onClick={() => openIssue(request)} className="rounded-lg bg-blue-600 px-3 py-1.5 text-[10px] font-bold text-white hover:bg-blue-700">{statusLabel(request[6]) === 'In Progress' ? 'Continue' : 'Issue'}</button></div></td></tr>)}</tbody></table></div><div className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">{visibleRequests.length ? `Showing 1 to ${visibleRequests.length} of ${requests.length} entries` : 'No assigned requests match these filters.'}</div></section>
    {selectedRequest && <section className="rounded-xl border border-blue-100 bg-blue-50 p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="text-sm font-extrabold text-[#102b50]">{selectedRequest[0]}</h3><p className="mt-1 text-[10px] text-slate-600">Requested by {selectedRequest[1]} for {selectedRequest[2]}.</p></div><button type="button" onClick={() => setSelectedRequest(null)} aria-label="Close request details"><X className="h-4 w-4" /></button></div><div className="mt-3 grid gap-3 text-[10px] sm:grid-cols-4"><p><b>Department</b><br />{selectedRequest[2]}</p><p><b>Quantity</b><br />{selectedRequest[3]} items</p><p><b>Required date</b><br />{selectedRequest[5]}</p><p><b>Priority</b><br />{selectedRequest[7]}</p></div><button type="button" onClick={() => openIssue(selectedRequest)} className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-[10px] font-bold text-white">Open Issue Items</button></section>}
    <DashboardPagination page={currentPage} pageCount={pageCount} total={filteredRequests.length} pageSize={pageSize} onPageChange={setPage} />
  </div>;
}

function ReceiveItemsView({ onCancel, transactions = [] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [status, setStatus] = useState('All Status');
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState('');
  const allFilteredDeliveries = transactions.filter((delivery) => `${delivery[0]} ${delivery[1]} ${delivery[2]}`.toLowerCase().includes(searchTerm.toLowerCase()) && (status === 'All Status' || delivery[6] === status));
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(allFilteredDeliveries.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const filteredDeliveries = allFilteredDeliveries.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const receivedQuantity = transactions.reduce((total, transaction) => total + Number(transaction[4] || 0), 0);
  const receivedToday = transactions.filter((transaction) => transaction[5] === new Date().toLocaleDateString()).length;
  const statusTone = (value) => value === 'Pending' ? 'bg-amber-50 text-amber-700' : value === 'Under Inspection' || value === 'Verification Required' ? 'bg-orange-50 text-orange-700' : value === 'Partially Received' ? 'bg-purple-50 text-purple-700' : 'bg-emerald-50 text-emerald-700';
    const action = (message) => setNotice(`Smart receiving: ${message}`);

  return <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-blue-700">Dashboard / Receive Items</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Receive Items</h2><p className="text-[11px] text-slate-500">Receive, inspect and add delivered items to store inventory.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600"><X className="h-4 w-4" />Dashboard</button></div>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><StatCard title="Receiving Records" value={transactions.length} subtitle="Live inbound records" icon={PackageOpen} tone="text-amber-600" /><StatCard title="Received Today" value={receivedToday} subtitle="Inbound records today" icon={CheckCircle2} tone="text-emerald-600" /><StatCard title="Items Received" value={receivedQuantity} subtitle="Live recorded quantity" icon={Package} tone="text-blue-600" /><StatCard title="Pending Verification" value={transactions.filter((transaction) => transaction[6] !== 'Recorded').length} subtitle="Needs inspection" icon={ClipboardList} tone="text-purple-600" /></section>
    <div className="flex flex-wrap gap-2"><button type="button" onClick={() => action('new delivery form opened.')} className="rounded-lg bg-blue-600 px-4 py-2.5 text-[11px] font-bold text-white">+ Receive New Delivery</button><button type="button" onClick={() => action('receiving history opened.')} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[11px] font-bold text-slate-600">View Receiving History</button><button type="button" onClick={() => action('delivery list refreshed.')} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[11px] font-bold text-slate-600">Refresh</button><button type="button" onClick={() => action('receiving report exported.')} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[11px] font-bold text-slate-600">Export Report</button></div>
    <section className="grid gap-4 xl:grid-cols-[1.5fr_0.75fr]"><div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="p-4"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-xs font-extrabold text-slate-800">Pending Deliveries</h3><div className="flex gap-2"><label className="relative"><span className="sr-only">Search deliveries</span><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search delivery, PO, supplier or item..." className="w-56 rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-[10px] outline-none" /></label><select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px]"><option>All Status</option><option>Pending</option><option>Under Inspection</option><option>Partially Received</option><option>Verification Required</option></select></div></div></div><div className="overflow-x-auto"><table className="w-full min-w-[800px] text-left text-[10px]"><thead className="bg-slate-50"><tr>{['Delivery ID', 'Purchase Order', 'Supplier', 'Items', 'Expected Qty', 'Delivery Date', 'Status', 'Action'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{filteredDeliveries.map((delivery) => <tr key={delivery[0]} className="border-t border-slate-100"><td className="px-3 py-2.5 font-semibold">{delivery[0]}</td><td className="px-3 py-2.5">{delivery[1]}</td><td className="px-3 py-2.5">{delivery[2]}</td><td className="px-3 py-2.5">{delivery[3]}</td><td className="px-3 py-2.5">{delivery[4]}</td><td className="px-3 py-2.5">{delivery[5]}</td><td className="px-3 py-2.5"><span className={`rounded px-2 py-1 text-[9px] font-bold ${statusTone(delivery[6])}`}>{delivery[6]}</span></td><td className="px-3 py-2.5"><div className="flex gap-1"><button type="button" onClick={() => action(`${delivery[0]} details opened.`)} className="rounded p-1.5 text-blue-700" aria-label={`View ${delivery[0]}`}><Eye className="h-4 w-4" /></button><button type="button" onClick={() => action(`${delivery[0]} inspection started.`)} className="rounded p-1.5 text-emerald-700" aria-label={`Inspect ${delivery[0]}`}><CheckCircle2 className="h-4 w-4" /></button></div></td></tr>)}</tbody></table></div><p className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">Showing 1 to {filteredDeliveries.length} of 8 deliveries</p></div><aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold text-slate-800">Receiving Summary (Today)</h3><div className="mt-4 space-y-3 text-[10px]"><p className="flex justify-between">Total Deliveries <b>12</b></p><p className="flex justify-between">Total Items Received <b>245</b></p><p className="flex justify-between">Total Quantity <b>1,245</b></p><p className="flex justify-between">Damaged Items <b>32</b></p><p className="flex justify-between">Accepted Quantity <b className="text-emerald-700">1,213</b></p><p className="flex justify-between">Pending Verification <b className="text-amber-700">3</b></p></div><div className="mt-6 border-t border-slate-100 pt-4"><h3 className="text-xs font-extrabold">Item Condition (This Month)</h3><div className="mt-3 flex items-center gap-3"><div className="h-24 w-24 rounded-full" style={{ background: 'conic-gradient(#16a34a 0 78%, #2563eb 78% 91%, #f59e0b 91% 97%, #ef4444 97% 100%)' }} /><div className="space-y-1 text-[9px]"><p>● Good <b>1,120 (78%)</b></p><p className="text-blue-700">● Damaged <b>190 (13%)</b></p><p className="text-amber-600">● Partially Damaged <b>80 (6%)</b></p><p className="text-red-600">● Missing / Rejected <b>45 (3%)</b></p></div></div></div></aside></section>
    <section className="grid gap-4 xl:grid-cols-[1.5fr_0.75fr]"><div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between p-4"><h3 className="text-xs font-extrabold">Recent Receiving Transactions</h3><button type="button" onClick={() => action('complete receiving history opened.')} className="text-[10px] font-bold text-blue-600">View All History</button></div><DataTable headings={['Receipt ID', 'Delivery ID', 'Supplier', 'Items', 'Quantity', 'Received By', 'Date', 'Status']} rows={transactions}>{(transaction) => transaction.map((value) => <td key={value} className="px-2 py-2">{value}</td>)}</DataTable></div><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold">Receiving Trend (Last 7 Days)</h3><div className="mt-4 flex h-32 items-end gap-2 border-b border-l border-slate-200 px-2">{[80, 120, 160, 140, 190, 205, 245].map((value, index) => <div key={value} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span className="text-[8px] font-bold text-blue-700">{value}</span><div className="w-3 rounded-t bg-blue-600" style={{ height: `${(value / 245) * 78}%` }} /><span className="text-[8px] text-slate-500">{['5 May', '6 May', '7 May', '8 May', '9 May', '10 May', '11 May'][index]}</span></div>)}</div></div></section>{notice && <p className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700">{notice}</p>}
    <DashboardPagination page={currentPage} pageCount={pageCount} total={allFilteredDeliveries.length} pageSize={pageSize} onPageChange={setPage} />
  </div>;
}

function ProfileView({ onCancel, displayName, employeeId, department, email, activities = [] }) {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const [profile, setProfile] = useState({
      name: displayName || 'Storekeeper',
    employeeId: employeeId || 'STK-2025-0012',
    department: department || 'Store Management',
    email: email || 'kebede.m@bdu.edu.et',
    phone: '+251 91 123 4567',
    location: 'Main Store, BDU',
  });
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const updatePassword = async () => {
    if (!passwords.current || !passwords.next || passwords.next !== passwords.confirm) {
      setNotice('Enter all password fields and make sure the new passwords match.');
      return;
    }
    try {
      await authService.changePassword(passwords.current, passwords.next);
      setPasswords({ current: '', next: '', confirm: '' });
      setNotice('Account password updated successfully.');
    } catch (error) {
      setNotice(error.response?.data?.message || 'Unable to update the password.');
    }
  };
  const saveProfile = async () => {
    try {
      await authService.updateProfile({ name: profile.name, email: profile.email, phone: profile.phone, profilePhoto: getStoredProfilePhoto(STOREKEEPER_PROFILE_PHOTO_KEY) || user?.profilePhoto || '' });
      setNotice('Profile changes saved successfully.');
      setEditing(false);
    } catch (error) {
      setNotice(error.response?.data?.message || 'Unable to save profile changes.');
    }
  };
  const toggleEditing = () => {
    if (editing) {
      saveProfile();
      return;
    }
    setEditing(true);
    setNotice('Profile editing enabled.');
  };
  const handleProfileAction = (event) => {
    if (event.target.closest('button')?.textContent.includes('Save Profile')) saveProfile();
  };

  if (typeof window === 'undefined') return <div onClick={handleProfileAction} className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-blue-700">Dashboard / Profile</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Profile</h2><p className="text-[11px] text-slate-500">View and manage your profile information and account settings.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600"><X className="h-4 w-4" />Dashboard</button></div>
  {/* const toggleEditing = () => {
    if (editing) {
      saveProfile();
      return;
    }
    setEditing(true);
    setNotice('Profile editing enabled.'); */}
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between p-4"><h3 className="text-xs font-extrabold">Recent Activities</h3><button type="button" onClick={() => setNotice('Full Smart activity report opened.')} className="text-[10px] font-bold text-blue-600">View Full Activity Report</button></div><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-[10px]"><thead className="bg-slate-50"><tr>{['#', 'Action', 'Details', 'Reference', 'Date & Time', 'More'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{activities.map((activity, index) => <tr key={activity[2]} className="border-t border-slate-100"><td className="px-3 py-2.5">{index + 1}</td><td className="px-3 py-2.5"><span className={`rounded px-2 py-1 text-[9px] font-bold ${activity[4]}`}>{activity[0]}</span></td><td className="px-3 py-2.5">{activity[1]}</td><td className="px-3 py-2.5 font-semibold">{activity[2]}</td><td className="px-3 py-2.5">{activity[3]}</td><td className="px-3 py-2.5"><button type="button" onClick={() => setNotice(`${activity[2]} activity details opened.`)} className="rounded border border-slate-200 px-2 py-1 text-slate-600" aria-label={`More details for ${activity[2]}`}>...</button></td></tr>)}</tbody></table></div><button type="button" onClick={() => setNotice('All Smart activities opened.')} className="m-3 text-[10px] font-bold text-blue-600">View All Activities {'->'}</button></section>{notice && <p className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700">{notice}</p>}
  </div>;
  return <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
    <section className="grid gap-4 xl:grid-cols-[1.35fr_0.85fr]"><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold">Profile Information</h3><div className="mt-4 grid gap-5 sm:grid-cols-[150px_1fr]"><div className="text-center"><div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-slate-200 text-3xl font-extrabold text-slate-500">{profile.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</div><p className="mt-2 text-lg font-extrabold">{profile.name}</p><span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold text-blue-700">Storekeeper</span><p className="mt-3 text-[10px] text-slate-500">Manage your personal and account information</p></div><div className="space-y-2 text-[10px]"><div className="flex justify-between border-b border-slate-100 py-1.5"><b>Full Name</b>{editing ? <input value={profile.name} onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))} className="w-2/3 rounded border border-slate-200 px-2 py-1 text-right" /> : <span>{profile.name}</span>}</div><div className="flex justify-between border-b border-slate-100 py-1.5"><b>Employee ID</b>{editing ? <input value={profile.employeeId} onChange={(event) => setProfile((current) => ({ ...current, employeeId: event.target.value }))} className="w-2/3 rounded border border-slate-200 px-2 py-1 text-right" /> : <span>{profile.employeeId}</span>}</div><div className="flex justify-between border-b border-slate-100 py-1.5"><b>Role</b><span>Storekeeper</span></div><div className="flex justify-between border-b border-slate-100 py-1.5"><b>Department</b>{editing ? <input value={profile.department} onChange={(event) => setProfile((current) => ({ ...current, department: event.target.value }))} className="w-2/3 rounded border border-slate-200 px-2 py-1 text-right" /> : <span>{profile.department}</span>}</div><div className="flex justify-between border-b border-slate-100 py-1.5"><b>Email</b>{editing ? <input value={profile.email} onChange={(event) => setProfile((current) => ({ ...current, email: event.target.value }))} className="w-2/3 rounded border border-slate-200 px-2 py-1 text-right" /> : <span>{profile.email}</span>}</div><div className="flex justify-between border-b border-slate-100 py-1.5"><b>Phone</b>{editing ? <input value={profile.phone} onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))} className="w-2/3 rounded border border-slate-200 px-2 py-1 text-right" /> : <span>{profile.phone}</span>}</div><div className="flex justify-between border-b border-slate-100 py-1.5"><b>Location</b>{editing ? <input value={profile.location} onChange={(event) => setProfile((current) => ({ ...current, location: event.target.value }))} className="w-2/3 rounded border border-slate-200 px-2 py-1 text-right" /> : <span>{profile.location}</span>}</div><div className="flex justify-between py-1.5"><b>Status</b><span className="rounded bg-emerald-50 px-2 py-1 font-bold text-emerald-700">Active</span></div><button type="button" onClick={toggleEditing} className="mt-2 w-full rounded-lg bg-blue-600 px-4 py-2 text-[11px] font-bold text-white">{editing ? 'Save Profile' : 'Edit Profile'}</button></div></div></div><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold">Security & Access</h3><div className="mt-4 space-y-3 text-[10px]"><label className="block"><span className="mb-1.5 block font-bold">Current Password</span><input type="password" value={passwords.current} onChange={(event) => setPasswords((current) => ({ ...current, current: event.target.value }))} placeholder="Enter current password" className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-blue-500" /></label><label className="block"><span className="mb-1.5 block font-bold">New Password</span><input type="password" value={passwords.next} onChange={(event) => setPasswords((current) => ({ ...current, next: event.target.value }))} placeholder="Enter new password" className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-blue-500" /></label><label className="block"><span className="mb-1.5 block font-bold">Confirm New Password</span><input type="password" value={passwords.confirm} onChange={(event) => setPasswords((current) => ({ ...current, confirm: event.target.value }))} placeholder="Re-enter new password" className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-blue-500" /></label><button type="button" onClick={updatePassword} className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-[11px] font-bold text-white">Update Password</button></div></div></section>
  </div>;
}

export function NotificationsView({ onCancel }) {
  const [activeTab, setActiveTab] = useState('All');
  const [readIds, setReadIds] = useState([]);
  const [notice, setNotice] = useState('');
  const { notifications: liveNotifications, markAllRead: markAllReadFromHook } = useNotifications();
    const notifications = liveNotifications.map((notification) => [notification._id, notification.title, notification.message, notification.type?.includes('stock') ? 'Alerts' : notification.type?.includes('request') || notification.type?.includes('asset') ? 'Requests' : 'System', formatDateTime(notification.createdAt), notification.type?.includes('stock') || notification.type?.includes('lost') ? 'Critical' : 'Info', notification.read]);
    const unreadNotifications = notifications.filter((notification) => !notification[6] && notification[3] !== 'System');
  const tabs = ['All', `Unread (${unreadNotifications.length})`, 'Alerts', 'Requests', 'System'];
  const matchingNotifications = notifications.filter((notification) => activeTab === 'All' || activeTab.startsWith(notification[3]) || (activeTab.startsWith('Unread') && !notification[6]));
  const filteredNotifications = matchingNotifications;
  const markAllNotificationsRead = async () => { await markAllReadFromHook(); setNotice('All Smart notifications marked as read.'); };
  const markAllRead = markAllNotificationsRead;
  const typeTone = (type) => type === 'Critical' ? 'bg-amber-50 text-amber-700' : type === 'Success' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700';

  return <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-blue-700">Dashboard / Notifications</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Notifications</h2><p className="text-[11px] text-slate-500">View and manage all system notifications and alerts.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600"><X className="h-4 w-4" />Dashboard</button></div>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><StatCard title="All Notifications" value={notifications.length} subtitle="Total notifications" icon={Bell} tone="text-blue-600" /><StatCard title="Unread" value={unreadNotifications.length} subtitle="New notifications" icon={CheckCircle2} tone="text-emerald-600" /><StatCard title="Alerts" value={notifications.filter((notification) => notification[3] === 'Alerts').length} subtitle="Require attention" icon={TriangleAlert} tone="text-amber-600" /><StatCard title="Information" value={notifications.filter((notification) => notification[3] === 'System').length} subtitle="General updates" icon={FileSpreadsheet} tone="text-purple-600" /></section>
    <section className="grid gap-4 xl:grid-cols-[1.55fr_0.75fr]"><div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><div className="flex flex-wrap gap-4">{tabs.map((tab) => <button type="button" key={tab} onClick={() => setActiveTab(tab)} className={`border-b-2 pb-2 text-[10px] font-bold ${activeTab === tab ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500'}`}>{tab}</button>)}</div><div className="flex gap-2"><button type="button" onClick={markAllRead} className="rounded-lg border border-blue-200 px-3 py-1.5 text-[10px] font-bold text-blue-700">Mark all as read</button><button type="button" onClick={() => setNotice('Notification preferences opened.')} className="rounded-lg border border-slate-200 px-3 py-1.5 text-[10px] font-bold text-slate-600">Settings</button></div></div><div>{filteredNotifications.map((notification) => <div key={notification[0]} className={`flex items-start gap-3 border-b border-slate-100 p-4 ${readIds.includes(notification[0]) ? 'opacity-60' : ''}`}><span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${notification[5] === 'Critical' ? 'bg-amber-500' : notification[5] === 'Success' ? 'bg-emerald-500' : 'bg-blue-500'}`} /><div className="flex-1"><div className="flex flex-wrap items-center gap-2"><b className="text-[11px]">{notification[1]}</b><span className={`rounded px-2 py-0.5 text-[9px] font-bold ${typeTone(notification[5])}`}>{notification[3]}</span></div><p className="mt-1 text-[10px] text-slate-600">{notification[2]}</p></div><span className="whitespace-nowrap text-[9px] text-slate-500">{notification[4]}</span><button type="button" onClick={() => { setReadIds((ids) => ids.includes(notification[0]) ? ids : [...ids, notification[0]]); setNotice(`${notification[1]} marked as read.`); }} className="rounded border border-slate-200 px-2 py-1 text-slate-500" aria-label={`Manage ${notification[1]}`}>...</button></div>)}</div><p className="px-4 py-3 text-[10px] text-slate-500">Showing 1 to {filteredNotifications.length} of 18 notifications</p></div><aside className="space-y-4"><section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold">Notification Summary</h3><div className="mt-4 flex items-center gap-4"><div className="h-28 w-28 rounded-full" style={{ background: 'conic-gradient(#2563eb 0 11%, #f59e0b 11% 44%, #8b5cf6 44% 100%)' }} /><div className="space-y-2 text-[10px]"><p className="text-blue-700">● Unread <b>2 (11.1%)</b></p><p className="text-amber-600">● Alerts <b>6 (33.3%)</b></p><p className="text-purple-700">● Information <b>12 (66.7%)</b></p></div></div></section><section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold">Recent Alerts</h3><div className="mt-3 space-y-3 text-[10px]"><p className="border-b border-slate-100 pb-2"><b>A4 Paper is critically low</b><span className="block text-slate-500">Current: 5, Minimum: 20</span></p><p className="border-b border-slate-100 pb-2"><b>Toner Cartridge is out of stock</b><span className="block text-slate-500">Please create a requisition</span></p><p><b>Blue Pen stock is low</b><span className="block text-slate-500">Current: 12, Minimum: 25</span></p></div></section><section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold">Notification Preferences</h3><div className="mt-3 space-y-2 text-[10px]"><button type="button" onClick={() => setNotice('Alert preferences opened.')} className="block w-full rounded border border-slate-100 p-2 text-left">Alert Preferences <span className="block text-slate-500">Configure alert notifications</span></button><button type="button" onClick={() => setNotice('Email notification settings opened.')} className="block w-full rounded border border-slate-100 p-2 text-left">Email Notifications <span className="block text-slate-500">Manage email notification settings</span></button><button type="button" onClick={() => setNotice('Push notification settings opened.')} className="block w-full rounded border border-slate-100 p-2 text-left">Push Notifications <span className="block text-slate-500">Manage browser push notifications</span></button></div></section></aside></section>{notice && <p className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700">{notice}</p>}
  </div>;
}

function LegacyLowStockItemsView({ onCancel, liveItems = [] }) {
  const [warehouse, setWarehouse] = useState('Main Store');
  const [category, setCategory] = useState('All Categories');
  const [itemType, setItemType] = useState('All Types');
  const [showSample, setShowSample] = useState(false);
  const [notice, setNotice] = useState('');
  const sampleItems = [['OFF-PAPER-A4', 'A4 Copy Paper', 'Office Supplies', 'Ream', 3, 10, 20], ['OFF-PEN-BLUE', 'Ballpoint Pen', 'Office Supplies', 'Piece', 6, 15, 30], ['FAC-CLEAN-LIQUID', 'Cleaning Liquid', 'Cleaning Materials', 'Liter', 0, 10, 20]];
  const items = liveItems.length ? liveItems : showSample ? sampleItems : [];
  const filteredItems = items.filter((item) => (category === 'All Categories' || item[2] === category) && (itemType === 'All Types' || item[3] === itemType));
  const reset = () => { setWarehouse('Main Store'); setCategory('All Categories'); setItemType('All Types'); setNotice('Low stock filters reset.'); };
  const stockUnits = items.reduce((total, item) => total + item[4], 0);
  const reorderUnits = items.reduce((total, item) => total + Math.max(item[6] - item[4], 0), 0);

  if (!items.length) return <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-emerald-700">Dashboard / Stock Alerts / Low Stock Items</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Low Stock Items</h2><p className="text-[11px] text-slate-500">Items that have reached or fallen below the minimum stock level.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600"><X className="h-4 w-4" />Dashboard</button></div><section className="rounded-xl border border-emerald-200 bg-emerald-50 p-8 text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" /><h3 className="mt-3 text-sm font-extrabold text-emerald-900">All inventory is above reorder level</h3><p className="mt-1 text-[11px] text-emerald-800">There are currently no low-stock items requiring action.</p><button type="button" onClick={() => setShowSample(true)} className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-[10px] font-bold text-white">View sample workflow</button></section></div>;

  return <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-emerald-700">Dashboard / Stock Alerts / Low Stock Items</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Low Stock Items</h2><p className="text-[11px] text-slate-500">Items that have reached or fallen below the minimum stock level.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><X className="h-4 w-4" />Dashboard</button></div>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="grid gap-3 lg:grid-cols-[1.2fr_1fr_1fr_1fr_auto_auto]"><label className="text-[10px] font-bold">Warehouse / Store<select value={warehouse} onChange={(event) => setWarehouse(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>Main Store</option><option>Central Warehouse</option></select></label><label className="text-[10px] font-bold">Category<select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>All Categories</option><option>Office Supplies</option><option>Printer Supplies</option><option>Electronics</option></select></label><label className="text-[10px] font-bold">Item Type<select value={itemType} onChange={(event) => setItemType(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>All Types</option><option>Piece</option><option>Box</option><option>Ream</option><option>Pack</option></select></label><label className="text-[10px] font-bold">Stock Status<select className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>Low Stock Only</option></select></label><button type="button" onClick={() => setNotice(`Smart low-stock filter applied for ${warehouse}.`)} className="self-end rounded-lg bg-emerald-600 px-4 py-2 text-[11px] font-bold text-white">Filter</button><button type="button" onClick={reset} className="self-end rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600">Clear</button></div></section>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><StatCard title="Low Stock Items" value="8" subtitle="Items" icon={TriangleAlert} tone="text-red-600" /><StatCard title="Total Current Stock" value={stockUnits} subtitle="Units" icon={Package} tone="text-amber-600" /><StatCard title="Reorder Needed" value={reorderUnits} subtitle="Units" icon={RotateCcw} tone="text-blue-600" /><StatCard title="Total Items" value="257" subtitle="All Items" icon={ClipboardList} tone="text-purple-600" /><StatCard title="At Risk of Stock Out" value="5" subtitle="Items" icon={TriangleAlert} tone="text-emerald-600" /></section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="p-4"><h3 className="text-xs font-extrabold text-emerald-700">Low Stock Items List</h3></div><div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-[10px]"><thead className="bg-slate-50 text-slate-600"><tr>{['#', 'Item Code', 'Item Name', 'Category', 'Unit', 'Current Stock', 'Min. Stock Level', 'Reorder Level', 'Status', 'Last Updated', 'Action'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{filteredItems.map((item, index) => <tr key={item[0]} className="border-t border-slate-100"><td className="px-3 py-2.5">{index + 1}</td><td className="px-3 py-2.5 font-semibold">{item[0]}</td><td className="px-3 py-2.5 font-semibold">{item[1]}</td><td className="px-3 py-2.5">{item[2]}</td><td className="px-3 py-2.5">{item[3]}</td><td className="px-3 py-2.5 font-bold text-red-600">{item[4]}</td><td className="px-3 py-2.5">{item[5]}</td><td className="px-3 py-2.5">{item[6]}</td><td className="px-3 py-2.5"><span className="rounded bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-700">Low Stock</span></td><td className="px-3 py-2.5">11 May 2025 09:15 AM</td><td className="px-3 py-2.5"><button type="button" onClick={() => setNotice(`Smart details opened for ${item[1]}.`)} className="rounded border border-emerald-200 p-1.5 text-emerald-700 hover:bg-emerald-50" aria-label={`View ${item[1]} details`}><Eye className="h-4 w-4" /></button></td></tr>)}</tbody></table></div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>Showing 1 to {filteredItems.length} of 8 entries</span><div className="flex items-center gap-1"><button type="button" className="rounded border border-slate-200 px-2 py-1" aria-label="Previous page">‹</button><button type="button" className="rounded bg-emerald-600 px-2.5 py-1 font-bold text-white">1</button><button type="button" className="rounded border border-slate-200 px-2 py-1" aria-label="Next page">›</button><select className="ml-3 rounded border border-slate-200 bg-white px-2 py-1"><option>10 / page</option><option>25 / page</option></select></div></div></section>
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-100 bg-amber-50 p-4"><div><p className="text-[11px] font-bold text-slate-800">Low stock items require attention.</p><p className="mt-1 text-[10px] text-slate-600">Create purchase requests to replenish stock and avoid stock outs.</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => setNotice('Smart purchase request prepared for all filtered low-stock items.')} className="rounded-lg border border-emerald-300 bg-white px-4 py-2.5 text-[11px] font-bold text-emerald-700">+ Create Purchase Request</button><button type="button" onClick={() => setNotice('Low stock items exported successfully.')} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-[11px] font-bold text-white">Export Low Stock Items</button></div></section>{notice && <p className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700">{notice}</p>}
  </div>;
}

void LegacyLowStockItemsView;

function LowStockItemsView({ onCancel, liveItems = [] }) {
  const { user } = useAuth();
  return <LowStockItemsWorkspace onCancel={onCancel} liveItems={liveItems} user={user} />;
}

function StockCountView({ onCancel, countRows = [] }) {
  const [items, setItems] = useState(countRows);
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('All Categories');
  const [itemType, setItemType] = useState('All Types');
  const [location, setLocation] = useState('All Locations');
  const [status, setStatus] = useState('All Status');
  const [notice, setNotice] = useState('');
  const [finalizing, setFinalizing] = useState(false);
  const [selectedCountItem, setSelectedCountItem] = useState(null);
  const [countNotes, setCountNotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('bdu-storekeeper-stock-count-notes') || '{}');
    } catch {
      return {};
    }
  });
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const allFilteredItems = items.filter((item) => {
    const matchesSearch = `${item[0]} ${item[1]}`.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = itemType === 'All Types' || String(item[2]).toLowerCase() === itemType.toLowerCase();
    const variance = item[4] - item[3];
    const matchesStatus = status === 'All Status' || (status === 'Match' ? variance === 0 : variance !== 0);
    const categoryNeedle = category.replace(' Supplies', '').toLowerCase();
    const matchesCategory = category === 'All Categories' || String(item[6]).toLowerCase().includes(categoryNeedle);
    const matchesLocation = location === 'All Locations' || item[7] === location;
    return matchesSearch && matchesType && matchesStatus && matchesCategory && matchesLocation;
  });
  const totalVariance = items.reduce((total, item) => total + item[4] - item[3], 0);
  const matchedCount = items.filter((item) => item[4] === item[3]).length;
  const varianceValue = items.reduce((total, item) => total + (item[4] - item[3]) * 18, 0);
  const pageCount = Math.max(Math.ceil(allFilteredItems.length / pageSize), 1);
  const safePage = Math.min(page, pageCount);
  const filteredItems = allFilteredItems.slice((safePage - 1) * pageSize, safePage * pageSize);
  const updateCount = (itemId, value) => setItems((current) => current.map((item) => item[0] === itemId ? [...item.slice(0, 4), value === '' ? '' : Number(value), item[5]] : item));
  const clearFilters = () => { setSearchTerm(''); setCategory('All Categories'); setItemType('All Types'); setLocation('All Locations'); setStatus('All Status'); setPage(1); setNotice('Stock count filters cleared.'); };
  const startNewCount = () => {
    setItems(countRows.map((item) => [...item.slice(0, 4), item[3], item[5], item[6], item[7]]));
    setSearchTerm('');
    setCategory('All Categories');
    setItemType('All Types');
    setLocation('All Locations');
    setStatus('All Status');
    setPage(1);
    setSelectedCountItem(null);
    setNotice('New stock count started from current system quantities.');
  };
  const saveDraft = () => {
    localStorage.setItem('bdu-storekeeper-stock-count-draft', JSON.stringify(items));
    setNotice('Stock count draft saved on this device.');
  };
  const finalize = async () => {
    if (finalizing) return;
    const invalidItem = items.find((item) => !Number.isInteger(Number(item[4])) || Number(item[4]) < 0 || !item[5]);
    if (invalidItem) {
      setNotice('Enter valid counted quantities for every item before finalizing.');
      return;
    }
    const variances = items.filter((item) => Number(item[4]) !== Number(item[3]));
    if (!variances.length) {
      setNotice('Stock count finalized. No inventory variances were found.');
      return;
    }
    setFinalizing(true);
    setNotice('Submitting stock count variances for approval...');
    let submittedCount = 0;
    try {
      for (const item of variances) {
        const response = await inventoryService.adjustStock({ itemId: item[5], adjustmentQuantity: Number(item[4]) - Number(item[3]), reason: `Physical stock count: ${item[1]}` });
        window.dispatchEvent(new CustomEvent('bdu:stock-adjustment-requested', { detail: response.data?.data }));
        submittedCount += 1;
      }
      localStorage.removeItem('bdu-storekeeper-stock-count-draft');
      setNotice(`${submittedCount} stock count variance request${submittedCount === 1 ? '' : 's'} submitted. Catalog quantities will change after approval and clerk verification.`);
    } catch (error) {
      setNotice(`${submittedCount} of ${variances.length} variance requests submitted before an error: ${error.response?.data?.message || 'Unable to submit the next variance.'}`);
    } finally {
      setFinalizing(false);
    }
  };
  const varianceTone = (variance) => variance === 0 ? 'text-slate-700' : variance > 0 ? 'text-emerald-700' : 'text-red-600';
  const handleCountAction = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const buttonText = button.textContent || '';

    if (buttonText.includes('Save as Draft')) {
      saveDraft();
      return;
    }

    if (buttonText.trim() === 'Filters') {
      setPage(1);
      setNotice('Smart count filters applied.');
      return;
    }

    if (buttonText.includes('Review & Finalize')) {
      const varianceItems = items.filter((item) => Number(item[4]) !== Number(item[3]));
      if (!varianceItems.length) {
        setNotice('No variances to review. Everything matches the system stock.');
        return;
      }
      setSelectedCountItem(varianceItems[0]);
      setNotice(`Reviewing variance for ${varianceItems[0][1]}.`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (button.getAttribute('aria-label')?.startsWith('Add note ')) {
      const itemName = button.getAttribute('aria-label').replace('Add note for ', '');
      setSelectedCountItem(items.find((item) => item[1] === itemName) || null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  useEffect(() => {
    localStorage.setItem('bdu-storekeeper-stock-count-notes', JSON.stringify(countNotes));
  }, [countNotes]);

  return <div onClick={handleCountAction} className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
    {notice && <p className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700" role="status">{notice}</p>}
    <div className="flex justify-end"><button type="button" onClick={startNewCount} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-[10px] font-bold text-white hover:bg-blue-700"><RotateCcw className="h-3.5 w-3.5" />New Stock Count</button></div>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[10px] text-slate-600"><span>Showing {allFilteredItems.length ? (safePage - 1) * pageSize + 1 : 0} to {Math.min(safePage * pageSize, allFilteredItems.length)} of {allFilteredItems.length} entries</span><div className="flex items-center gap-1"><button type="button" onClick={() => setPage((current) => Math.max(current - 1, 1))} disabled={safePage === 1} className="rounded border border-slate-200 px-2 py-1 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Previous stock count page">Previous</button>{Array.from({ length: pageCount }, (_, index) => index + 1).slice(Math.max(safePage - 3, 0), Math.min(safePage + 2, pageCount)).map((pageNumber) => <button type="button" key={pageNumber} onClick={() => setPage(pageNumber)} className={`rounded px-2.5 py-1 font-bold ${safePage === pageNumber ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600'}`} aria-label={`Go to stock count page ${pageNumber}`}>{pageNumber}</button>)}<button type="button" onClick={() => setPage((current) => Math.min(current + 1, pageCount))} disabled={safePage === pageCount} className="rounded border border-slate-200 px-2 py-1 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next stock count page">Next</button></div></div>
    {selectedCountItem && <section className="rounded-xl border border-blue-200 bg-blue-50 p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-blue-700">Variance review</p><h3 className="mt-1 text-sm font-extrabold text-[#102b50]">{selectedCountItem[1]}</h3><p className="mt-1 text-[10px] text-slate-600">System stock: {selectedCountItem[3]} {selectedCountItem[2]} | Counted: {selectedCountItem[4]} | Variance: {Number(selectedCountItem[4]) - Number(selectedCountItem[3])}</p></div><button type="button" onClick={() => setSelectedCountItem(null)} className="rounded p-1 text-slate-500 hover:bg-white" aria-label="Close variance review"><X className="h-4 w-4" /></button></div><label className="mt-3 block text-[10px] font-bold text-slate-700">Count note<textarea value={countNotes[selectedCountItem[0]] || ''} onChange={(event) => setCountNotes((current) => ({ ...current, [selectedCountItem[0]]: event.target.value }))} placeholder="Explain the variance or add an inspection note..." rows="3" className="mt-1.5 w-full resize-none rounded-lg border border-blue-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-blue-500" /></label><div className="mt-3 flex justify-end gap-2"><button type="button" onClick={() => { setNotice(`Note saved for ${selectedCountItem[1]}.`); setSelectedCountItem(null); }} className="rounded-lg bg-blue-600 px-3 py-2 text-[10px] font-bold text-white">Save note</button></div></section>}
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-blue-700">Dashboard / Stock Count / New Stock Count</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Stock Count</h2><p className="text-[11px] text-slate-500">Perform physical count of items and reconcile with system stock.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><X className="h-4 w-4" />Dashboard</button></div>
    <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-4"><div><span className="text-[10px] font-bold">Count Reference</span><p className="mt-2 text-[11px] font-bold text-blue-700">SC-2025-0012</p><span className="mt-4 block text-[10px] font-bold">Count Date</span><p className="mt-2 text-[11px]">11/05/2025</p></div><div><span className="text-[10px] font-bold">Warehouse / Store</span><p className="mt-2 text-[11px] font-semibold">Main Store</p><span className="mt-4 block text-[10px] font-bold">Count Time</span><p className="mt-2 text-[11px]">09:15 AM</p></div><div><span className="text-[10px] font-bold">Counted By</span><p className="mt-2 text-[11px] font-semibold">Kebede Worku</p><span className="mt-4 block text-[10px] font-bold">Status</span><span className="mt-2 inline-block rounded bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700">In Progress</span></div><div><span className="text-[10px] font-bold">Remarks</span><p className="mt-2 text-[11px]">Monthly stock count for May 2025.</p><span className="mt-4 block text-[10px] font-bold">Counting Method</span><p className="mt-2 text-[11px]">Full Count</p></div></section>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="grid gap-3 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr_auto_auto]"><label className="relative"><span className="sr-only">Search count items</span><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search by item name or code..." className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-[11px] outline-none focus:border-blue-500" /></label><select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>All Categories</option><option>Office Supplies</option></select><select value={itemType} onChange={(event) => setItemType(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>All Types</option><option>Piece</option><option>Ream</option><option>Box</option></select><select value={location} onChange={(event) => setLocation(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>All Locations</option><option>Main Store</option></select><select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>All Status</option><option>Match</option><option>Mismatch</option></select><button type="button" onClick={() => setNotice('Smart count filters applied.')} className="rounded-lg border border-blue-200 px-3 py-2 text-[11px] font-bold text-blue-700">Filters</button><button type="button" onClick={clearFilters} className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600"><RotateCcw className="h-3.5 w-3.5" />Clear</button></div></section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between p-4"><h3 className="text-xs font-extrabold text-blue-700">Items to Count ({items.length})</h3><span className="text-[10px] text-slate-500">Showing {filteredItems.length} of {items.length} entries</span></div><div className="overflow-x-auto"><table className="w-full min-w-[920px] text-left text-[10px]"><thead className="bg-slate-50 text-slate-600"><tr>{['#', 'Item Code', 'Item Name', 'Unit', 'System Stock', 'Counted Qty', 'Variance', 'Variance Value (ETB)', 'Status', 'Action'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{filteredItems.map((item, index) => { const variance = item[4] - item[3]; return <tr key={item[0]} className="border-t border-slate-100"><td className="px-3 py-2.5">{index + 1}</td><td className="px-3 py-2.5 font-semibold">{item[0]}</td><td className="px-3 py-2.5 font-semibold">{item[1]}</td><td className="px-3 py-2.5">{item[2]}</td><td className="px-3 py-2.5 font-bold text-emerald-700">{item[3]}</td><td className="px-3 py-2.5"><input type="number" min="0" value={item[4]} onChange={(event) => updateCount(item[0], event.target.value)} className="w-16 rounded border border-slate-200 px-2 py-1 text-center outline-none focus:border-blue-500" /></td><td className={`px-3 py-2.5 font-bold ${varianceTone(variance)}`}>{variance > 0 ? `+${variance}` : variance}</td><td className={`px-3 py-2.5 font-bold ${varianceTone(variance)}`}>{(variance * 18).toFixed(2)}</td><td className="px-3 py-2.5"><span className={`rounded px-2 py-1 text-[9px] font-bold ${variance === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>{variance === 0 ? 'Match' : 'Mismatch'}</span></td><td className="px-3 py-2.5"><button type="button" onClick={() => setNotice(`${item[1]} count note opened.`)} className="rounded p-1.5 text-blue-700 hover:bg-blue-50" aria-label={`Add note for ${item[1]}`}>▣</button></td></tr>; })}</tbody></table></div><div className="flex flex-wrap justify-end gap-6 border-t border-slate-100 px-4 py-3 text-[10px] font-bold">Total Variance (Items): <b className={varianceTone(totalVariance)}>{totalVariance > 0 ? `+${totalVariance}` : totalVariance}</b><span>Total Variance Value (ETB): <b className={varianceTone(varianceValue)}>{varianceValue.toFixed(2)}</b></span></div></section>
    <section className="grid gap-4 lg:grid-cols-[0.85fr_1fr_1fr]"><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold text-blue-700">Count Summary</h3><div className="mt-3 space-y-2 text-[10px]"><p className="flex justify-between">Total Items Counted <b>{items.length}</b></p><p className="flex justify-between">Matched Items <b className="text-emerald-700">{matchedCount}</b></p><p className="flex justify-between">Mismatched Items <b className="text-red-600">{items.length - matchedCount}</b></p><p className="flex justify-between">Total Variance (Items) <b className={varianceTone(totalVariance)}>{totalVariance}</b></p><p className="flex justify-between">Total Variance Value <b className="text-red-600">{varianceValue.toFixed(2)}</b></p></div></div><label className="rounded-xl border border-slate-200 bg-white p-4 text-[10px] font-bold shadow-sm">Notes (Optional)<textarea maxLength="500" onChange={(event) => setNotice(`${event.target.value.length} / 500 characters`)} placeholder="Add any notes about this stock count..." rows="5" className="mt-3 w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-[11px] outline-none focus:border-blue-500" /></label><label className="rounded-xl border border-slate-200 bg-white p-4 text-[10px] font-bold shadow-sm">Attachments (Optional)<span className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 p-5 text-center font-normal text-slate-500"><Paperclip className="h-5 w-5" /><span className="mt-2">Drop & drop files here or <b className="text-blue-700">browse</b></span><span className="mt-1">Supports: PDF, JPG, PNG (Max 5MB)</span><input type="file" className="hidden" /></span></label></section>
    {notice && <p className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700">{notice}</p>}<div className="flex flex-wrap justify-end gap-3"><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[11px] font-bold text-slate-600"><X className="h-4 w-4" />Cancel Count</button><button type="button" onClick={saveDraft} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[11px] font-bold text-slate-600"><Save className="h-4 w-4" />Save as Draft</button><button type="button" onClick={() => { const varianceItems = items.filter((item) => Number(item[4]) !== Number(item[3])); setSelectedCountItem(varianceItems[0] || null); setNotice(varianceItems.length ? `Reviewing variance for ${varianceItems[0][1]}.` : 'No variances to review. Everything matches the system stock.'); }} className="rounded-lg bg-blue-600 px-4 py-2.5 text-[11px] font-bold text-white">Review &amp; Finalize</button><button type="button" onClick={finalize} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-[11px] font-bold text-white">Finalize Count</button></div>
  </div>;
}

function ReportsHubView({ onCancel }) {
  const [notice, setNotice] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleName, setScheduleName] = useState('');
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [scheduledReports, setScheduledReports] = useState([['Daily Stock Summary', 'Daily - 08:00 AM', '12 May 2025 08:00 AM'], ['Weekly Low Stock Report', 'Weekly - Monday', '12 May 2025 08:00 AM'], ['Monthly Inventory Report', 'Monthly - 1st', '01 Jun 2025 08:00 AM']]);
  const categories = [['Inventory Reports', 'Stock levels, stock movement, inventory valuation.', 'text-blue-700 bg-blue-50'], ['Transaction Reports', 'Receive, issue and transfer transaction reports.', 'text-emerald-700 bg-emerald-50'], ['Exception Reports', 'Low stock, out of stock, expired items and other exceptions.', 'text-amber-700 bg-amber-50'], ['Audit Reports', 'User activities, changes and system audit trails.', 'text-purple-700 bg-purple-50'], ['Performance Reports', 'Store performance, KPIs and trends analysis.', 'text-cyan-700 bg-cyan-50']];
  const recentReports = [['Stock Summary Report', 'Inventory', '11 May 2025 09:30 AM', 'PDF'], ['Low Stock Items Report', 'Exception', '11 May 2025 09:15 AM', 'Excel'], ['Item Movement Report', 'Transaction', '10 May 2025 04:20 PM', 'PDF'], ['Purchase Summary Report', 'Transaction', '10 May 2025 02:10 PM', 'Excel'], ['Stock Valuation Report', 'Inventory', '09 May 2025 11:45 AM', 'PDF']];
  const favorites = ['Stock Summary Report', 'Low Stock Items Report', 'Item Movement Report', 'Stock Valuation Report', 'Expired Items Report'];
  const action = (message) => setNotice(message);
  const downloadReport = (reportName, format = 'CSV') => {
    const rows = [['Report Name', 'Report Type', 'Generated By', 'Generated On', 'Format'], [reportName, 'Store Operations', 'Storekeeper', new Date().toLocaleString(), format]];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n');
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${reportName.replace(/\s+/g, '-').toLowerCase()}.csv`);
  };
  const handleReportAction = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const label = button.getAttribute('aria-label') || '';
    const text = button.textContent || '';

    if (label.startsWith('Download ')) {
      const reportName = label.replace('Download ', '');
      const format = button.closest('tr')?.querySelector('td:nth-last-child(2)')?.textContent?.trim() || 'CSV';
      downloadReport(reportName, format);
      setNotice(`${reportName} downloaded successfully.`);
      return;
    }

    if (label.startsWith('Preview ')) {
      const reportName = label.replace('Preview ', '');
      setSelectedReport(reportName);
      setNotice(`${reportName} preview opened. The report is ready for review.`);
      return;
    }

    if (text.includes('Create Scheduled Report')) {
      setScheduleOpen(true);
      return;
    }

    if (text.includes('Create Custom Report')) {
      setCustomOpen(true);
      return;
    }

    if (text.includes('Save schedule') && scheduleName.trim()) {
      setScheduledReports((current) => [...current, [scheduleName.trim(), 'Weekly - Monday', 'Next Monday 08:00 AM']]);
      setScheduleOpen(false);
      setNotice(`${scheduleName.trim()} scheduled successfully.`);
      setScheduleName('');
    }
  };

  return <div onClick={handleReportAction} className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
    {notice && <p className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700" role="status">{notice}</p>}
    {customOpen && <section className="rounded-xl border border-blue-200 bg-blue-50 p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-blue-700">Custom report request</p><h3 className="mt-1 text-sm font-extrabold text-[#102b50]">Create a custom report</h3></div><button type="button" onClick={() => setCustomOpen(false)} className="rounded p-1 text-slate-500 hover:bg-white" aria-label="Close custom report form"><X className="h-4 w-4" /></button></div><label className="mt-3 block text-[10px] font-bold">Report name<input value={customName} onChange={(event) => setCustomName(event.target.value)} placeholder="e.g. Monthly department stock report" className="mt-1.5 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-blue-500" /></label><div className="mt-3 flex justify-end gap-2"><button type="button" onClick={() => setCustomOpen(false)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-600">Cancel</button><button type="button" onClick={() => { if (!customName.trim()) { setNotice('Enter a custom report name before creating it.'); return; } downloadReport(customName.trim(), 'CSV'); setCustomOpen(false); setNotice(`${customName.trim()} created and downloaded.`); setCustomName(''); }} className="rounded-lg bg-blue-600 px-3 py-2 text-[10px] font-bold text-white">Create report</button></div></section>}
    {selectedReport && <section className="rounded-xl border border-blue-200 bg-blue-50 p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-blue-700">Report preview</p><h3 className="mt-1 text-sm font-extrabold text-[#102b50]">{selectedReport}</h3><p className="mt-2 text-[10px] text-slate-600">This report is ready to review and export.</p></div><button type="button" onClick={() => setSelectedReport(null)} className="rounded p-1 text-slate-500 hover:bg-white" aria-label="Close report preview"><X className="h-4 w-4" /></button></div><div className="mt-3 grid gap-3 text-[10px] sm:grid-cols-3"><p><b>Generated by</b><br />Storekeeper</p><p><b>Generated on</b><br />{new Date().toLocaleString()}</p><p><b>Status</b><br /><span className="font-bold text-emerald-700">Ready</span></p></div><button type="button" onClick={() => downloadReport(selectedReport)} className="mt-3 rounded-lg bg-blue-600 px-3 py-2 text-[10px] font-bold text-white">Download preview CSV</button></section>}
    {scheduleOpen && <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-emerald-700">Create scheduled report</p><h3 className="mt-1 text-sm font-extrabold text-[#102b50]">New schedule</h3></div><button type="button" onClick={() => setScheduleOpen(false)} className="rounded p-1 text-slate-500 hover:bg-white" aria-label="Close scheduled report form"><X className="h-4 w-4" /></button></div><label className="mt-3 block text-[10px] font-bold">Report name<input value={scheduleName} onChange={(event) => setScheduleName(event.target.value)} placeholder="e.g. Weekly stock summary" className="mt-1.5 w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-emerald-500" /></label><div className="mt-3 flex justify-end gap-2"><button type="button" onClick={() => setScheduleOpen(false)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-600">Cancel</button><button type="button" onClick={() => { if (!scheduleName.trim()) { setNotice('Enter a report name before saving the schedule.'); return; } setScheduleOpen(false); setNotice(`${scheduleName.trim()} scheduled successfully.`); setScheduleName(''); }} className="rounded-lg bg-emerald-600 px-3 py-2 text-[10px] font-bold text-white">Save schedule</button></div></section>}
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-blue-700">Dashboard / Reports</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Reports</h2><p className="text-[11px] text-slate-500">Generate and view reports to analyze store operations and inventory performance.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600"><X className="h-4 w-4" />Dashboard</button></div>
    <section><h3 className="mb-2 text-xs font-extrabold text-blue-700">1. Report Categories</h3><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{categories.map(([title, description, tone]) => <button type="button" key={title} onClick={() => action(`Smart ${title} opened.`)} className={`rounded-xl border border-slate-200 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${tone}`}><FileSpreadsheet className="h-7 w-7" /><h4 className="mt-3 text-xs font-extrabold">{title}</h4><p className="mt-2 min-h-8 text-[10px] text-slate-600">{description}</p><span className="mt-3 block text-[10px] font-bold">View Reports {'->'}</span></button>)}</div></section>
    <section className="grid gap-4 xl:grid-cols-[1.5fr_0.75fr]"><div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between p-4"><h3 className="text-xs font-extrabold text-blue-700">2. Recent Reports</h3><button type="button" onClick={() => action('All Smart reports opened.')} className="text-[10px] font-bold text-blue-600">View All Reports</button></div><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-[10px]"><thead className="bg-slate-50"><tr>{['#', 'Report Name', 'Report Type', 'Generated By', 'Generated On', 'Format', 'Action'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{recentReports.map((report, index) => <tr key={report[0]} className="border-t border-slate-100"><td className="px-3 py-2.5">{index + 1}</td><td className="px-3 py-2.5 font-semibold">{report[0]}</td><td className="px-3 py-2.5">{report[1]}</td><td className="px-3 py-2.5">Kebede Worku</td><td className="px-3 py-2.5">{report[2]}</td><td className="px-3 py-2.5 font-bold text-red-600">{report[3]}</td><td className="px-3 py-2.5"><div className="flex gap-1"><button type="button" onClick={() => action(`${report[0]} downloaded as ${report[3]}.`)} className="rounded p-1.5 text-blue-700 hover:bg-blue-50" aria-label={`Download ${report[0]}`}><Save className="h-4 w-4" /></button><button type="button" onClick={() => action(`${report[0]} preview opened.`)} className="rounded p-1.5 text-blue-700 hover:bg-blue-50" aria-label={`Preview ${report[0]}`}><Eye className="h-4 w-4" /></button></div></td></tr>)}</tbody></table></div><p className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">Showing 1 to 5 of 18 entries</p></div><div><h3 className="mb-2 text-xs font-extrabold text-blue-700">3. Reports Summary (This Month)</h3><div className="grid gap-3 sm:grid-cols-2"><StatCard title="Reports Generated" value="18" subtitle="+28.6% vs Last Month" icon={FileSpreadsheet} tone="text-blue-600" /><StatCard title="Unique Report Types" value="6" subtitle="+20.0% vs Last Month" icon={Users} tone="text-emerald-600" /><StatCard title="Reports Downloaded" value="36" subtitle="+35.0% vs Last Month" icon={Save} tone="text-amber-600" /><StatCard title="On-time Generation" value="92%" subtitle="+4.5% vs Last Month" icon={CalendarDays} tone="text-purple-600" /></div></div></section>
    <section className="grid gap-4 xl:grid-cols-[1.5fr_0.75fr]"><div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between p-4"><h3 className="text-xs font-extrabold text-blue-700">4. Scheduled Reports</h3><button type="button" onClick={() => action('Scheduled report creation opened.')} className="rounded-lg border border-blue-200 px-3 py-1.5 text-[10px] font-bold text-blue-700">+ Create Scheduled Report</button></div><DataTable headings={['Report Name', 'Frequency', 'Next Run', 'Recipients', 'Status', 'Action']} rows={scheduledReports}>{(report) => <><td className="px-2 py-2 font-semibold">{report[0]}</td><td className="px-2 py-2">{report[1]}</td><td className="px-2 py-2">{report[2]}</td><td className="px-2 py-2">store@bdu.edu.et</td><td className="px-2 py-2"><span className="rounded bg-emerald-50 px-2 py-1 text-[9px] font-bold text-emerald-700">Active</span></td><td className="px-2 py-2"><button type="button" onClick={() => action(`${report[0]} schedule edited.`)} className="text-blue-700">Edit</button></td></>}</DataTable></div><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold text-blue-700">5. Favorite Reports</h3><div className="mt-3 space-y-2">{favorites.map((favorite) => <div key={favorite} className="flex items-center gap-2 text-[10px]"><span className="text-amber-500">*</span><span className="flex-1 font-semibold">{favorite}</span><button type="button" onClick={() => action(`${favorite} run started.`)} className="rounded border border-slate-200 px-2 py-1 text-[9px] font-bold text-blue-700">Run</button></div>)}</div></div></section>
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4"><div><p className="text-[11px] font-bold text-slate-800">Need a custom report?</p><p className="mt-1 text-[10px] text-slate-600">Contact your system administrator to create a custom report tailored to your needs.</p></div><button type="button" onClick={() => action('Smart custom report request started.')} className="rounded-lg bg-blue-600 px-4 py-2.5 text-[11px] font-bold text-white">+ Create Custom Report</button></section>{notice && <p className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700">{notice}</p>}
  </div>;
}

function ReportsView({ onCancel }) {
  return <ReportsHubView onCancel={onCancel} />;
}

export function InventoryReportView({ onCancel, managedItems = [] }) {
  const [reportType, setReportType] = useState('Inventory Report');
  const [category, setCategory] = useState('All Categories');
  const [itemType, setItemType] = useState('All Types');
  const [warehouse, setWarehouse] = useState('Main Store');
  const [notice, setNotice] = useState('');
  const reportRows = managedItems.slice(0, 5);
  const categoryValues = [['Office Supplies', 485300], ['Printer Supplies', 321750], ['Electronics', 212450], ['Cleaning Materials', 128360], ['Others', 97770]];
  const trendValues = [4120, 4320, 4680, 5230, 5610, 5842];
  const maxTrend = Math.max(...trendValues);
  const reset = () => { setReportType('Inventory Report'); setCategory('All Categories'); setItemType('All Types'); setWarehouse('Main Store'); setNotice('Report filters reset.'); };
  const exportReport = (format) => setNotice(`Smart ${reportType} exported to ${format}.`);
  const statusTone = (value) => value === 'In Stock' ? 'bg-emerald-50 text-emerald-700' : value === 'Low Stock' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700';

  return <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-blue-700">Dashboard / Reports / Inventory Report</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Inventory Report</h2><p className="text-[11px] text-slate-500">View inventory levels and stock valuation with Smart operational reporting.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><X className="h-4 w-4" />Dashboard</button></div>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold text-blue-700">1. Report Filters</h3><div className="mt-3 grid gap-3 lg:grid-cols-[1.2fr_1.2fr_1fr_1fr_1fr_auto_auto]"><label className="text-[10px] font-bold">Report Type<select value={reportType} onChange={(event) => setReportType(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>Inventory Report</option><option>Stock Status Report</option><option>Low Stock Report</option><option>Issue Transaction Report</option></select></label><label className="text-[10px] font-bold">Date Range<input type="text" defaultValue="01/05/2025 - 11/05/2025" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px]" /></label><label className="text-[10px] font-bold">Category<select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>All Categories</option><option>Office Supplies</option><option>Printer Supplies</option><option>Electronics</option></select></label><label className="text-[10px] font-bold">Item Type<select value={itemType} onChange={(event) => setItemType(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>All Types</option><option>Piece</option><option>Ream</option><option>Box</option></select></label><label className="text-[10px] font-bold">Warehouse / Store<select value={warehouse} onChange={(event) => setWarehouse(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>Main Store</option><option>Central Warehouse</option></select></label><button type="button" onClick={() => setNotice(`${reportType} generated for ${warehouse}.`)} className="self-end rounded-lg bg-blue-600 px-4 py-2 text-[11px] font-bold text-white">Search</button><button type="button" onClick={reset} className="self-end rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600">Reset</button></div></section>
    <section><h3 className="mb-2 text-xs font-extrabold text-blue-700">2. Summary</h3><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><StatCard title="Total Items" value="257" subtitle="Different Items" icon={Package} tone="text-blue-600" /><StatCard title="Total Stock Quantity" value="5,842" subtitle="All Items" icon={Warehouse} tone="text-emerald-600" /><StatCard title="Total Stock Value (ETB)" value="1,245,630.50" subtitle="Estimated Value" icon={FileSpreadsheet} tone="text-amber-600" /><StatCard title="Low Stock Items" value="8" subtitle="Requires Attention" icon={TriangleAlert} tone="text-red-600" /><StatCard title="Out of Stock Items" value="5" subtitle="Not Available" icon={PackageOpen} tone="text-purple-600" /></div></section>
    <section className="grid gap-4 xl:grid-cols-3"><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold text-blue-700">3. Stock Status Overview</h3><div className="mt-4 flex items-center gap-4"><div className="relative h-32 w-32 shrink-0 rounded-full" style={{ background: 'conic-gradient(#16a34a 0 81.3%, #f59e0b 81.3% 84.4%, #ef4444 84.4% 86.3%, #cbd5e1 86.3% 100%)' }}><div className="absolute inset-8 flex flex-col items-center justify-center rounded-full bg-white"><b className="text-xl">257</b><span className="text-[9px] text-slate-500">Total</span></div></div><div className="space-y-2 text-[10px]"><p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-green-600" />In Stock <b className="ml-2">209 (81.3%)</b></p><p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />Low Stock <b className="ml-2">8 (3.1%)</b></p><p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-red-500" />Out of Stock <b className="ml-2">5 (1.9%)</b></p><p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-slate-300" />Other / N/A <b className="ml-2">35 (13.6%)</b></p></div></div></div><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold text-blue-700">4. Top 5 Categories by Stock Value (ETB)</h3><div className="mt-4 flex h-32 items-end justify-between gap-2 border-b border-l border-slate-200 px-2">{categoryValues.map(([label, value]) => <div key={label} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span className="text-[8px] font-bold text-slate-600">{(value / 1000).toFixed(0)}K</span><div className="w-full max-w-8 rounded-t bg-blue-600" style={{ height: `${(value / 500000) * 80}%` }} /><span className="line-clamp-2 text-center text-[8px] text-slate-500">{label}</span></div>)}</div></div><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold text-blue-700">5. Stock Trend (Last 6 Months)</h3><div className="mt-4 flex h-32 items-end gap-1 border-b border-l border-slate-200 px-2">{trendValues.map((value, index) => <div key={value} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span className="text-[8px] font-bold text-slate-600">{value.toLocaleString()}</span><div className="w-2 rounded-t bg-emerald-600" style={{ height: `${(value / maxTrend) * 80}%` }} /><span className="text-[8px] text-slate-500">{['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May'][index]}</span></div>)}</div></div></section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between p-4"><h3 className="text-xs font-extrabold text-blue-700">6. Detailed Report</h3><button type="button" onClick={() => setNotice('Showing the complete Smart inventory report.')} className="text-[10px] font-bold text-blue-600">View More</button></div><div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-[10px]"><thead className="bg-slate-50 text-slate-600"><tr>{['#', 'Item Code', 'Item Name', 'Category', 'Unit', 'Opening Stock', 'Received', 'Issued', 'Closing Stock', 'Unit Cost (ETB)', 'Total Value (ETB)', 'Status'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{reportRows.map((item, index) => <tr key={item[0]} className="border-t border-slate-100"><td className="px-3 py-2.5">{index + 1}</td><td className="px-3 py-2.5 font-semibold">{item[0]}</td><td className="px-3 py-2.5 font-semibold">{item[1]}</td><td className="px-3 py-2.5">{item[2]}</td><td className="px-3 py-2.5">{item[3]}</td><td className="px-3 py-2.5">{item[4] + 10}</td><td className="px-3 py-2.5">{index === 0 ? 20 : index === 1 ? 50 : 0}</td><td className="px-3 py-2.5">{index === 0 ? 10 : index === 1 ? 20 : index === 2 ? 1 : 2}</td><td className="px-3 py-2.5 font-bold text-emerald-700">{item[4]}</td><td className="px-3 py-2.5">{item[5].toLocaleString()}</td><td className="px-3 py-2.5">{(item[4] * item[5]).toLocaleString()}</td><td className="px-3 py-2.5"><span className={`rounded px-2 py-1 text-[9px] font-bold ${statusTone(item[6])}`}>{item[6]}</span></td></tr>)}</tbody></table></div><p className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">Showing 1 to 5 of 257 entries</p></section>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold text-blue-700">7. Export Report</h3><div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-[10px] text-slate-500">Export the report in your preferred format.</p><div className="flex flex-wrap gap-2"><button type="button" onClick={() => exportReport('Excel')} className="rounded-lg border border-emerald-200 px-3 py-2 text-[11px] font-bold text-emerald-700">Export to Excel</button><button type="button" onClick={() => exportReport('PDF')} className="rounded-lg border border-red-200 px-3 py-2 text-[11px] font-bold text-red-600">Export to PDF</button><button type="button" onClick={() => exportReport('print')} className="rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600">Print Report</button></div></div></section>
    {notice && <p className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700">{notice}</p>}
  </div>;
}

function StockManagementView({ onCancel, items: initialItems = [] }) {
  const [items, setItems] = useState(initialItems);
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('All Categories');
  const [itemType, setItemType] = useState('All Types');
  const [status, setStatus] = useState('All Status');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editingId, setEditingId] = useState('');
  const [editValue, setEditValue] = useState('');
  const [editReason, setEditReason] = useState('');
  const [editingCostId, setEditingCostId] = useState('');
  const [costValue, setCostValue] = useState('');
  const [costReason, setCostReason] = useState('');
  const [savingCost, setSavingCost] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [notice, setNotice] = useState('');

  const filteredItems = items.filter((item) => {
    const searchable = `${item[0]} ${item[1]} ${item[2]}`.toLowerCase();
    const matchesSearch = searchable.includes(searchTerm.toLowerCase());
    const matchesCategory = category === 'All Categories' || item[2] === category;
    const matchesType = itemType === 'All Types' || item[3] === itemType;
    const matchesStatus = status === 'All Status' || item[6] === status;
    return matchesSearch && matchesCategory && matchesType && matchesStatus;
  });
  const pageCount = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageItems = filteredItems.slice((safePage - 1) * pageSize, safePage * pageSize);
  const pageNumbers = [...new Set([1, safePage - 1, safePage, safePage + 1, pageCount].filter((pageNumber) => pageNumber >= 1 && pageNumber <= pageCount))];
  const pricedItems = items.filter((item) => Number.isFinite(Number(item[5])) && Number(item[5]) > 0);
  const unpricedCount = items.length - pricedItems.length;
  const inventoryValue = pricedItems.reduce((total, item) => total + Number(item[4] || 0) * Number(item[5]), 0);
  const formatMoney = (value) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  const lowStock = items.filter((item) => item[6] === 'Low Stock');
  const statusTone = (value) => value === 'In Stock' ? 'bg-emerald-50 text-emerald-700' : value === 'Low Stock' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700';
  const saveStock = async (itemId) => {
    const item = items.find((entry) => entry[0] === itemId);
    const nextQuantity = Number(editValue);
    if (!item || !item[8]) {
      setNotice('This inventory item cannot be updated because its catalog ID is missing.');
      return;
    }
    if (!Number.isInteger(nextQuantity) || nextQuantity < 0) {
      setNotice('Enter a whole-number stock quantity of zero or greater.');
      return;
    }
    if (!editReason.trim()) {
      setNotice('Add a reason so reviewers can verify this catalog change.');
      return;
    }
    const adjustmentQuantity = nextQuantity - Number(item[4]);
    if (adjustmentQuantity === 0) {
      setEditingId('');
      return;
    }
    setNotice('Saving stock adjustment...');
    try {
      const response = await inventoryService.adjustStock({ itemId: item[8], adjustmentQuantity, reason: editReason.trim() });
      window.dispatchEvent(new CustomEvent('bdu:stock-adjustment-requested', { detail: response.data?.data }));
      setEditingId('');
      setEditReason('');
      setNotice(`${item[1]} edit sent for head approval. Current catalog stock remains ${item[4]} until clerk verification.`);
    } catch (error) {
      setNotice(error.response?.data?.message || 'Unable to update stock. Please try again.');
    }
  };
  const saveUnitCost = async (itemCode) => {
    const item = items.find((entry) => entry[0] === itemCode);
    const nextCost = Number(costValue);
    if (!item || !item[8]) {
      setNotice('This catalog item cannot be updated because its ID is missing.');
      return;
    }
    if (!Number.isFinite(nextCost) || nextCost <= 0 || Number(nextCost.toFixed(2)) !== nextCost) {
      setNotice('Enter a unit cost greater than zero with no more than two decimal places.');
      return;
    }
    if (!costReason.trim() || costReason.trim().length > 500) {
      setNotice('Provide a reason of 1 to 500 characters for the cost change.');
      return;
    }
    setSavingCost(true);
    setNotice('Saving unit cost...');
    try {
      const response = await inventoryService.updateUnitCost(item[8], nextCost, costReason.trim());
      const savedCost = Number(response.data?.data?.unitCost ?? nextCost);
      const updatedItem = [...item.slice(0, 5), savedCost, ...item.slice(6)];
      setItems((current) => current.map((entry) => entry[0] === itemCode ? updatedItem : entry));
      setSelectedItem((current) => current?.[0] === itemCode ? updatedItem : current);
      window.dispatchEvent(new CustomEvent('bdu:unit-cost-updated', { detail: { itemId: item[8], unitCost: savedCost } }));
      setEditingCostId('');
      setCostValue('');
      setCostReason('');
      setNotice(`Unit cost saved for ${item[1]}. Total value recalculated from current stock.`);
    } catch (error) {
      setNotice(error.response?.data?.message || 'Unable to save unit cost. Please try again.');
    } finally {
      setSavingCost(false);
    }
  };
  const clearFilters = () => { setSearchTerm(''); setCategory('All Categories'); setItemType('All Types'); setStatus('All Status'); setPage(1); };
  const openItemDetails = (event) => {
    const editButton = event.target.closest('button[aria-label^="Edit "][aria-label$=" stock"]');
    if (editButton) {
      const itemName = editButton.getAttribute('aria-label').replace(/^Edit | stock$/g, '');
      const item = items.find((entry) => entry[1] === itemName);
      if (item) {
        setEditingId(item[0]);
        setEditValue(item[4]);
        setEditReason('');
      }
      return;
    }
    const actionButton = event.target.closest('button[aria-label^="View "][aria-label$=" details"]');
    if (!actionButton) return;
    const itemName = actionButton.getAttribute('aria-label').replace(/^View | details$/g, '');
    const item = items.find((entry) => entry[1] === itemName);
    if (item) setSelectedItem(item);
  };

  return <div onClick={openItemDetails} className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
    {notice && <p className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700" role="status">{notice}</p>}
    {editingId && <label className="block max-w-xl text-[10px] font-bold text-slate-700">Reason for stock edit<input value={editReason} onChange={(event) => setEditReason(event.target.value)} maxLength={500} placeholder="Explain the stock correction" className="mt-1 block w-full rounded border border-slate-200 px-3 py-2 text-[11px] font-normal" /></label>}
    {selectedItem && <section className="rounded-lg border border-blue-200 bg-blue-50 p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-blue-700">Inventory details</p><h3 className="mt-1 text-sm font-extrabold text-[#102b50]">{selectedItem[1]}</h3></div><button type="button" onClick={() => { setSelectedItem(null); setEditingCostId(''); setCostValue(''); setCostReason(''); }} className="rounded p-1 text-slate-500 hover:bg-white" aria-label="Close inventory details"><X className="h-4 w-4" /></button></div><div className="mt-3 grid gap-3 text-[10px] sm:grid-cols-4"><p><b>Item code</b><br />{selectedItem[0]}</p><p><b>Category</b><br />{selectedItem[2]}</p><p><b>Unit</b><br />{selectedItem[3]}</p><p><b>Current stock</b><br /><strong className="text-emerald-700">{selectedItem[4]}</strong></p><p><b>Reorder level</b><br />{selectedItem[7]}</p><p><b>Unit cost</b><br />{Number(selectedItem[5]) > 0 ? `ETB ${formatMoney(Number(selectedItem[5]))}` : <span className="text-amber-700">Not set</span>}</p><p><b>Total value</b><br />{Number(selectedItem[5]) > 0 ? `ETB ${formatMoney(Number(selectedItem[4] || 0) * Number(selectedItem[5]))}` : <span className="text-slate-500">Not valued</span>}</p></div><div className="mt-3 flex flex-wrap items-end gap-2">{editingCostId === selectedItem[0] ? <><label className="text-[10px] font-bold text-slate-700">Unit cost (ETB)<input type="number" min="0.01" step="0.01" value={costValue} onChange={(event) => setCostValue(event.target.value)} placeholder="Enter cost" className="mt-1 block w-36 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-normal outline-none focus:border-blue-500" /></label><label className="text-[10px] font-bold text-slate-700">Reason for change<input type="text" maxLength={500} value={costReason} onChange={(event) => setCostReason(event.target.value)} placeholder="Invoice or price reference" className="mt-1 block w-56 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-normal outline-none focus:border-blue-500" /></label><button type="button" onClick={() => void saveUnitCost(selectedItem[0])} disabled={savingCost} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-[10px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50"><Save className="h-3.5 w-3.5" />{savingCost ? 'Saving...' : 'Save unit cost'}</button><button type="button" onClick={() => { setEditingCostId(''); setCostValue(''); setCostReason(''); }} disabled={savingCost} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-600 disabled:opacity-50">Cancel</button></> : <button type="button" onClick={() => { setEditingCostId(selectedItem[0]); setCostValue(Number(selectedItem[5]) > 0 ? String(selectedItem[5]) : ''); setCostReason(''); }} className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[10px] font-bold text-emerald-800 hover:bg-emerald-50"><CircleDollarSign className="h-3.5 w-3.5" />Set unit cost</button>}<button type="button" onClick={() => { setEditingId(selectedItem[0]); setEditValue(selectedItem[4]); setEditReason(''); setSelectedItem(null); }} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-[10px] font-bold text-white"><Pencil className="h-3.5 w-3.5" />Edit stock</button></div></section>}
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-blue-700">Dashboard / Stock Management</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Stock Management</h2><p className="text-[11px] text-slate-500">View current stock levels and manage inventory with Smart stock intelligence.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><X className="h-4 w-4" />Dashboard</button></div><section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{items.slice(0, 4).map((item) => <div key={item[0]} className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm"><ItemIdentity imageUrl={item[9]} name={item[1]} code={item[0]} /><p className="mt-2 text-[10px] text-slate-500">{item[4]} {item[3]} available</p></div>)}</section>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6"><StatCard title="Catalog Items" value={items.length} subtitle="Live catalog records" icon={Package} tone="text-blue-600" /><StatCard title="Total Stock Quantity" value={items.reduce((total, item) => total + Number(item[4] || 0), 0).toLocaleString()} subtitle="Live store units" icon={Warehouse} tone="text-emerald-600" /><StatCard title="Catalog Match" value={`${items.filter((item) => item[0] && item[1]).length}/${items.length}`} subtitle="Code and name present" icon={CheckCircle2} tone="text-cyan-600" /><StatCard title="Low Stock Items" value={lowStock.length} subtitle="Requires attention" icon={TriangleAlert} tone="text-red-600" /><StatCard title="Stock Count Variance" value="Open Stock Count" subtitle="Review matched items and variance" icon={CalendarDays} tone="text-purple-600" /><StatCard title="Inventory Valuation" value={`ETB ${formatMoney(inventoryValue)}`} subtitle={unpricedCount ? `${unpricedCount} items need a unit cost` : 'Based on configured unit costs'} icon={FileSpreadsheet} tone="text-emerald-700" /></section>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="grid gap-3 lg:grid-cols-[1.5fr_1fr_1fr_1fr_auto_auto]"><label className="relative block"><span className="sr-only">Search inventory</span><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setPage(1); }} placeholder="Search by item name, code or category..." className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-[11px] outline-none focus:border-blue-500" /></label><label className="relative"><span className="sr-only">Category</span><select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }} className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none"><option>All Categories</option><option>Office Supplies</option><option>Printer Supplies</option><option>Electronics</option></select><Filter className="pointer-events-none absolute right-2 top-2.5 h-3.5 w-3.5 text-slate-400" /></label><label><span className="sr-only">Item type</span><select value={itemType} onChange={(event) => { setItemType(event.target.value); setPage(1); }} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none"><option>All Types</option><option>Piece</option><option>Ream</option><option>Box</option></select></label><label><span className="sr-only">Status</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none"><option>All Status</option><option>In Stock</option><option>Low Stock</option><option>Out of Stock</option></select></label><button type="button" onClick={() => { setPage(1); setNotice(`${filteredItems.length} matching inventory items.`); }} className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-[11px] font-bold text-blue-700 hover:bg-blue-50"><SlidersHorizontal className="h-4 w-4" />Filters</button><button type="button" onClick={clearFilters} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><RotateCcw className="h-4 w-4" />Clear</button></div></section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[1100px] text-left text-[11px]"><thead className="bg-slate-50 text-slate-600"><tr>{['#', 'Item Code', 'Item Name', 'Category', 'Unit', 'Current Stock', 'Unit Cost (ETB)', 'Total Value (ETB)', 'Status', 'Action'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{pageItems.map((item, index) => { const unitCost = Number(item[5]); const hasUnitCost = Number.isFinite(unitCost) && unitCost > 0; return <tr key={item[0]} className="border-t border-slate-100 hover:bg-blue-50/40"><td className="px-3 py-3">{(safePage - 1) * pageSize + index + 1}</td><td className="px-3 py-3 font-semibold">{item[0]}</td><td className="px-3 py-3 font-semibold">{item[1]}</td><td className="px-3 py-3">{item[2]}</td><td className="px-3 py-3">{item[3]}</td><td className={`px-3 py-3 font-bold ${item[4] === 0 ? 'text-red-600' : item[4] <= 8 ? 'text-amber-600' : 'text-emerald-700'}`}>{editingId === item[0] ? <input type="number" min="0" value={editValue} onChange={(event) => setEditValue(event.target.value)} className="w-16 rounded border border-blue-300 px-1 py-1" /> : item[4]}</td><td className="px-3 py-3 font-medium">{hasUnitCost ? formatMoney(unitCost) : <span className="font-semibold text-amber-700">Not set</span>}</td><td className="px-3 py-3 font-semibold">{hasUnitCost ? formatMoney(Number(item[4] || 0) * unitCost) : <span className="text-slate-400">Not valued</span>}</td><td className="px-3 py-3"><span className={`rounded px-2 py-1 text-[9px] font-bold ${statusTone(item[6])}`}>{item[6]}</span></td><td className="px-3 py-3"><div className="flex items-center gap-1">{editingId === item[0] ? <button type="button" onClick={() => saveStock(item[0])} className="rounded p-1.5 text-emerald-700 hover:bg-emerald-50" aria-label={`Save ${item[1]} stock`}><Save className="h-4 w-4" /></button> : <button type="button" onClick={() => { setEditingId(item[0]); setEditValue(item[4]); }} className="rounded p-1.5 text-blue-700 hover:bg-blue-50" aria-label={`Edit ${item[1]} stock`}><Pencil className="h-4 w-4" /></button>}<button type="button" onClick={() => setNotice(`${item[1]} details are verified in the Smart inventory ledger.`)} className="rounded p-1.5 text-blue-700 hover:bg-blue-50" aria-label={`View ${item[1]} details`}><Eye className="h-4 w-4" /></button></div></td></tr>; })}</tbody></table></div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-500"><span>Showing {filteredItems.length ? (safePage - 1) * pageSize + 1 : 0} to {Math.min(safePage * pageSize, filteredItems.length)} of {filteredItems.length} items</span><div className="flex flex-wrap items-center gap-1"><label className="mr-2 flex items-center gap-2">Rows<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px]"><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option></select></label><button type="button" onClick={() => setPage(1)} disabled={safePage === 1} className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" aria-label="First page"><ChevronsLeft className="h-4 w-4" /></button><button type="button" onClick={() => setPage((current) => Math.max(current - 1, 1))} disabled={safePage === 1} className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>{pageNumbers.map((pageNumber, index) => <span key={pageNumber} className="inline-flex items-center gap-1">{index > 0 && pageNumber - pageNumbers[index - 1] > 1 && <span className="px-1" aria-hidden="true">...</span>}<button type="button" onClick={() => setPage(pageNumber)} aria-current={safePage === pageNumber ? 'page' : undefined} className={`min-w-8 rounded px-2.5 py-1 font-bold ${safePage === pageNumber ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{pageNumber}</button></span>)}<button type="button" onClick={() => setPage((current) => Math.min(current + 1, pageCount))} disabled={safePage === pageCount} className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next page"><ChevronRight className="h-4 w-4" /></button><button type="button" onClick={() => setPage(pageCount)} disabled={safePage === pageCount} className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Last page"><ChevronsRight className="h-4 w-4" /></button></div></div></section>
    <section className="grid gap-4 lg:grid-cols-2"><div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between p-4"><h3 className="text-xs font-extrabold text-amber-600">Low Stock Items</h3><button type="button" onClick={() => setStatus('Low Stock')} className="text-[10px] font-bold text-blue-600">View All</button></div><DataTable headings={['Item Code', 'Item Name', 'Current Stock', 'Reorder Level', 'Action']} rows={lowStock}>{(item) => <><td className="px-2 py-2">{item[0]}</td><td className="px-2 py-2 font-semibold">{item[1]}</td><td className="px-2 py-2 font-bold text-amber-600">{item[4]}</td><td className="px-2 py-2">{item[7]}</td><td className="px-2 py-2"><button type="button" onClick={() => setNotice(`Restock request prepared for ${item[1]}.`)} className="text-amber-600" aria-label={`Prepare restock for ${item[1]}`}><PackageCheck className="h-4 w-4" /></button></td></>}</DataTable></div><div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between p-4"><h3 className="text-xs font-extrabold text-purple-700">Items Expiring Soon</h3><button type="button" onClick={() => setNotice('Expiry report opened for review.')} className="text-[10px] font-bold text-blue-600">View All</button></div><DataTable headings={['Item Code', 'Item Name', 'Expiry Date', 'Days Left', 'Action']} rows={[["ITM-0009", 'Glue Stick', '25 May 2025', '14'], ["ITM-0010", 'Battery AA (pack)', '30 May 2025', '19'], ["ITM-0011", 'USB Flash Drive 16GB', '05 June 2025', '25']]}>{(item) => <><td className="px-2 py-2">{item[0]}</td><td className="px-2 py-2 font-semibold">{item[1]}</td><td className="px-2 py-2">{item[2]}</td><td className="px-2 py-2 font-bold text-purple-700">{item[3]}</td><td className="px-2 py-2"><button type="button" onClick={() => setNotice(`${item[1]} expiry details opened.`)} className="text-purple-700" aria-label={`View ${item[1]} expiry`}><Eye className="h-4 w-4" /></button></td></>}</DataTable></div></section>
    {notice && <p className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700">{notice}</p>}
  </div>;
}

function IssueItemsView({ requests, onIssue, onCancel }) {
  const [selectedRequestId, setSelectedRequestId] = useState(requests[0]?.[0] || '');
  const selectedRequest = requests.find(([requestId]) => requestId === selectedRequestId) || requests[0];
  const [quantity, setQuantity] = useState(selectedRequest?.[3] || '0');
  const [notice, setNotice] = useState('');
  const [availableAssets, setAvailableAssets] = useState([]);
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [preparing, setPreparing] = useState(false);
  const [preparedRequestIds, setPreparedRequestIds] = useState(() => new Set());

  const isNonConsumable = selectedRequest?.[10] === 'non_consumable';
  const maxAllowed = Number(selectedRequest?.[3] || 0);
  const isReady = ['ready', 'partially_issued'].includes(selectedRequest?.[6]) || preparedRequestIds.has(selectedRequest?.[8]);

  const handleRequestChange = (event) => {
    const nextRequest = requests.find(([requestId]) => requestId === event.target.value);
    setAvailableAssets([]);
    setSelectedAssetId('');
    setSelectedRequestId(event.target.value);
    setQuantity(nextRequest?.[3] || '0');
    setNotice('');
  };

  useEffect(() => {
    let active = true;
    if (!selectedRequest || !isNonConsumable || !selectedRequest[9]) return undefined;
    api.get('/assets', { params: { itemId: selectedRequest[9], status: 'available', limit: 100 } }).then(({ data }) => {
      if (!active) return;
      const assets = data.data || [];
      setAvailableAssets(assets);
      setSelectedAssetId(assets[0]?._id || '');
    }).catch(() => { if (active) setNotice('Unable to load available assets for this request.'); });
    return () => { active = false; };
  }, [selectedRequest, isNonConsumable]);

  const handleIssue = async (event) => {
    event.preventDefault();
    if (!selectedRequest) {
      setNotice('Select a valid request before issuing.');
      return;
    }
    if (!isReady) {
      setNotice('Prepare this assigned request before issuing stock.');
      return;
    }
    if (isNonConsumable) {
      if (!selectedAssetId) {
        setNotice('Select an available asset before issuing this request.');
        return;
      }
    }
    if (Number(quantity) < 1 || Number(quantity) > maxAllowed) {
      setNotice(`Enter a quantity from 1 to ${maxAllowed || 0}.`);
      return;
    }
    try {
      const issueBody = isNonConsumable ? { assetIds: [selectedAssetId], issuedQuantities: { [selectedRequest[9]]: 1 } } : { issuedQuantities: { [selectedRequest[9]]: Number(quantity) } };
      await api.post(`/requests/${selectedRequest[8]}/issue`, issueBody);
      await onIssue(selectedRequest[0], selectedRequest[9], Number(quantity));
      setNotice('Material issued successfully. The request is completed and the requester can acknowledge receipt.');
    } catch (error) {
      setNotice(error.response?.data?.message || 'The selected request could not be issued.');
    }
  };

  const prepareRequest = async () => {
    if (!selectedRequest || isReady || preparing) return;
    setPreparing(true);
    setNotice('Preparing request for issue...');
    try {
      await api.patch(`/requests/${selectedRequest[8]}/ready`);
      setNotice('Request is ready for issue. Verify quantities and continue.');
      setPreparedRequestIds((current) => new Set(current).add(selectedRequest[8]));
    } catch (error) {
      setNotice(error.response?.data?.message || 'The request could not be prepared for issue.');
    } finally {
      setPreparing(false);
    }
  };

  return <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold text-emerald-700">Store Operations / Issue Items</p><h2 className="mt-1 text-lg font-extrabold text-slate-900">Issue approved items</h2><p className="text-[11px] text-slate-500">Select items and issue them to the requester. Smart stock validation is active.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><X className="h-4 w-4" />Cancel</button></div>
    <form onSubmit={handleIssue} className="space-y-3">
      {isNonConsumable && <label className="block rounded-xl border border-blue-200 bg-blue-50 p-4 text-[10px] font-bold text-blue-800">Select asset to issue<select value={selectedAssetId} onChange={(event) => setSelectedAssetId(event.target.value)} className="mt-2 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-[11px] font-normal"><option value="">{availableAssets.length ? 'Select available asset' : 'Loading available assets...'}</option>{availableAssets.map((asset) => <option key={asset._id} value={asset._id}>{asset.assetTag} · {asset.serialNumber || 'No serial number'}</option>)}</select>{selectedAssetId && <button type="submit" className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-[10px] font-bold text-white">Issue selected asset</button>}</label>}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="border-b border-slate-100 pb-3 text-xs font-extrabold text-emerald-700">1. Request Information</h3><div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><label className="text-[10px] font-bold">Request ID<select value={selectedRequestId} onChange={handleRequestChange} className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold outline-none focus:border-emerald-500">{requests.length ? requests.map(([requestId]) => <option key={requestId} value={requestId}>{requestId}</option>) : <option>No approved requests</option>}</select></label><div><span className="text-[10px] font-bold">Requested By</span><p className="mt-2 text-[11px] font-semibold text-slate-700">{selectedRequest?.[1] || 'No requester selected'}</p><p className="text-[10px] text-slate-500">Administration Department</p></div><div><span className="text-[10px] font-bold">Requested Date</span><p className="mt-2 flex items-center gap-2 text-[11px] text-slate-700"><CalendarDays className="h-4 w-4 text-slate-500" />11 May 2025 09:30 AM</p></div><div className="rounded-lg bg-emerald-50 p-3"><span className="text-[10px] font-bold text-slate-600">Status</span><p className="mt-2 flex items-center gap-2 text-[11px] font-bold text-emerald-700"><CheckCircle2 className="h-4 w-4" />{isReady ? 'Ready for Issue' : 'Assigned'}</p><p className="mt-1 text-[10px] text-slate-500">{isReady ? 'Next: Issue and deduct stock' : 'Next: Prepare for issue'}</p>{!isReady && <button type="button" onClick={() => void prepareRequest()} disabled={preparing} className="mt-3 rounded-lg bg-emerald-600 px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50">{preparing ? 'Preparing...' : 'Prepare for issue'}</button>}</div></div></section>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="p-4"><h3 className="text-xs font-extrabold text-emerald-700">2. Items to Issue</h3></div><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-[10px]"><thead className="bg-slate-50 text-slate-600"><tr>{['#', 'Item Name', 'Specification', 'Unit', 'Requested Qty', 'Approved Qty', 'Available Stock', 'Qty to Issue', 'Action'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody><tr className="border-t border-slate-100"><td className="px-3 py-3">1</td><td className="px-3 py-3 font-semibold">{selectedRequest?.[2] || 'No item selected'}</td><td className="px-3 py-3">{isNonConsumable ? 'Physical asset checkout' : 'Standard issue stock'}</td><td className="px-3 py-3">{isNonConsumable ? 'Unit' : 'Piece'}</td><td className="px-3 py-3">{selectedRequest?.[3] || 0}</td><td className="px-3 py-3">{selectedRequest?.[3] || 0}</td><td className="px-3 py-3 font-bold text-emerald-700">{isNonConsumable ? (selectedRequest?.[11] ? 'Asset ready' : 'No available asset') : '120'}</td><td className="px-3 py-3"><input type="number" min="1" max={maxAllowed} value={quantity} onChange={(event) => setQuantity(event.target.value)} disabled={isNonConsumable} className={`w-24 rounded-lg border px-3 py-2 text-center text-[11px] outline-none ${isNonConsumable ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400' : 'border-slate-200 focus:border-emerald-500'}`} /></td><td className="px-3 py-3"><span className={`inline-flex items-center gap-1 font-bold ${isNonConsumable ? 'text-amber-700' : 'text-emerald-700'}`}><CheckCircle2 className="h-4 w-4" />{isNonConsumable ? 'Asset Gate' : 'OK'}</span></td></tr></tbody></table></div><div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[10px] font-bold text-slate-600"><span>Total Items: 1</span><span>Total Quantity to Issue: <b className="text-emerald-700">{isNonConsumable ? 1 : quantity || 0}</b></span></div></section>
      <div className="grid gap-3 lg:grid-cols-[1.55fr_0.75fr]"><section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold text-emerald-700">3. Issue Details</h3><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-[10px] font-bold">Issued To (Receiver)<select className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none"><option>{selectedRequest?.[1] || 'Select receiver'}</option></select></label><label className="text-[10px] font-bold">Issue Date<input type="date" defaultValue="2025-05-11" className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px] outline-none" /></label><label className="text-[10px] font-bold sm:col-span-2">Purpose / Remarks<textarea defaultValue="For regular office documentation and daily operations." rows="3" className="mt-2 w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-[11px] outline-none focus:border-emerald-500" /></label><label className="text-[10px] font-bold sm:col-span-2">Reference (Optional)<input placeholder="e.g. Delivery Note No." className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px] outline-none focus:border-emerald-500" /></label></div></section><aside className="space-y-3"><section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold text-emerald-700">4. Summary</h3><div className="mt-3 space-y-2 rounded-lg bg-emerald-50 p-3 text-[10px]"><p className="flex justify-between">Total Approved Quantity <b className="text-emerald-700">{selectedRequest?.[3] || 0}</b></p><p className="flex justify-between">Total Quantity to Issue <b className="text-emerald-700">{quantity || 0}</b></p><p className="flex justify-between">Total Items <b className="text-emerald-700">1</b></p></div></section><section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-extrabold text-emerald-700">5. Attachments (Optional)</h3><label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 p-4 text-center text-[10px] text-slate-500 hover:bg-slate-50"><Paperclip className="h-5 w-5 text-slate-500" /><span className="mt-2">Drop files here or <b className="text-emerald-700">browse</b></span><span className="mt-1">Supports: PDF, JPG, PNG (Max 5MB)</span><input type="file" className="hidden" /></label></section></aside></div>
      {notice && <p className={`rounded-lg px-3 py-2 text-[11px] font-semibold ${notice.startsWith('Issue recorded') ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{notice}</p>}
      <div className="flex flex-wrap justify-end gap-3"><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[11px] font-bold text-slate-600"><X className="h-4 w-4" />Cancel</button><button type="button" onClick={() => setNotice('Draft saved locally for this request.')} className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-4 py-2.5 text-[11px] font-bold text-emerald-700"><Save className="h-4 w-4" />Save as Draft</button><button type="submit" disabled={!isReady || isNonConsumable} className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-[11px] font-bold text-white shadow-sm ${!isReady || isNonConsumable ? 'cursor-not-allowed bg-slate-300' : 'bg-emerald-600 hover:bg-emerald-700'}`}><Send className="h-4 w-4" />Issue Items</button></div>
    </form>
  </div>;
}

function ItemIdentity({ imageUrl, name, code }) {
  const initials = (name || 'Item').split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return <div className="flex min-w-[190px] items-center gap-2"><div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-[10px] font-extrabold text-blue-700">{imageUrl ? <img src={imageUrl} alt={`${name} item`} className="h-full w-full object-cover" loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none'; }} /> : initials}</div><div className="min-w-0"><p className="truncate font-semibold text-slate-800">{name}</p><p className="truncate text-[9px] text-slate-500">{code || 'No item code'}</p></div></div>;
}

function InventoryOverviewView({ onCancel, onLowStock, inventory = [], lowStock = [], transactions = [] }) {
  const [category, setCategory] = useState('All Categories');
  const [itemType, setItemType] = useState('All Types');
  const [warehouse, setWarehouse] = useState('Main Store');
  const [notice, setNotice] = useState('');
  const categoryRows = Object.values(inventory.reduce((groups, entry) => { const name = entry.item?.category?.name || 'Uncategorized'; const group = groups[name] || [name, 0, 0]; group[1] += Number(entry.quantityOnHand || 0); groups[name] = group; return groups; }, {})).slice(0, 5).map(([name, quantity]) => [name, quantity.toLocaleString(), '-']);
  const movements = transactions.slice(0, 5).map((transaction) => [transaction.transactionDate ? new Date(transaction.transactionDate).toLocaleString() : '-', transaction.transactionNumber || transaction.documentNumber || '-', transaction.transactionType === 'out' ? 'Issue' : 'Receive', transaction.item?.name || 'Unknown item', String(transaction.quantity || 0)]);
  const lowAlerts = lowStock.slice(0, 5).map((entry) => [entry.item?.name || 'Unknown item', String(entry.quantityOnHand || 0), String(entry.reorderLevel || 0), entry.quantityOnHand === 0 ? 'Out of Stock' : 'Low Stock', entry.item?.imageUrl || '', entry.item?.code || '']);
  const totalQuantity = inventory.reduce((total, entry) => total + Number(entry.quantityOnHand || 0), 0);
  const outOfStockCount = inventory.filter((entry) => Number(entry.quantityOnHand || 0) === 0).length;
  const trendValues = [4120, 4320, 4680, 5230, 5610, 5842];
  const reset = () => { setCategory('All Categories'); setItemType('All Types'); setWarehouse('Main Store'); setNotice('Inventory overview filters reset.'); };

  return <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-blue-700">Dashboard / Inventory / Overview</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Inventory Overview</h2><p className="text-[11px] text-slate-500">Get a comprehensive view of stock levels, movements and inventory performance with Smart insights.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><X className="h-4 w-4" />Dashboard</button></div>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><StatCard title="Total Items" value={inventory.length} subtitle="Live inventory SKUs" icon={Package} tone="text-blue-600" /><StatCard title="Total Stock Quantity" value={totalQuantity.toLocaleString()} subtitle="Live units" icon={Warehouse} tone="text-emerald-600" /><StatCard title="Total Stock Value (ETB)" value="Live" subtitle="Current inventory" icon={FileSpreadsheet} tone="text-amber-600" /><StatCard title="Low Stock Items" value={lowStock.length} subtitle="Requires Attention" icon={TriangleAlert} tone="text-red-600" /><StatCard title="Out of Stock Items" value={outOfStockCount} subtitle="Not Available" icon={PackageOpen} tone="text-purple-600" /></section>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="grid gap-3 lg:grid-cols-[1.2fr_1.2fr_1fr_1fr_auto_auto]"><label className="text-[10px] font-bold">Date Range<input type="text" defaultValue="01/05/2025 - 11/05/2025" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px]" /></label><label className="text-[10px] font-bold">Warehouse / Store<select value={warehouse} onChange={(event) => setWarehouse(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>Main Store</option><option>Central Warehouse</option></select></label><label className="text-[10px] font-bold">Category<select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>All Categories</option><option>Office Supplies</option><option>Printer Supplies</option><option>Electronics</option></select></label><label className="text-[10px] font-bold">Item Type<select value={itemType} onChange={(event) => setItemType(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"><option>All Types</option><option>Piece</option><option>Ream</option><option>Box</option></select></label><button type="button" onClick={() => setNotice(`Smart inventory filters applied for ${warehouse}.`)} className="self-end rounded-lg bg-blue-600 px-4 py-2 text-[11px] font-bold text-white">Apply Filters</button><button type="button" onClick={reset} className="self-end rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600">Reset</button></div></section>
    <section className="grid gap-4 xl:grid-cols-[1fr_1.15fr_1.15fr]"><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><h3 className="text-xs font-extrabold text-blue-700">Stock Status Distribution</h3><button type="button" onClick={() => setNotice('Stock distribution details opened.')} className="text-[10px] font-bold text-blue-600">View Details</button></div><div className="mt-4 flex items-center gap-4"><div className="relative h-32 w-32 shrink-0 rounded-full" style={{ background: 'conic-gradient(#16a34a 0 81.3%, #f59e0b 81.3% 84.4%, #ef4444 84.4% 86.3%, #cbd5e1 86.3% 100%)' }}><div className="absolute inset-8 flex flex-col items-center justify-center rounded-full bg-white"><b className="text-xl">257</b><span className="text-[9px] text-slate-500">Total</span></div></div><div className="space-y-2 text-[10px]"><p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-green-600" />In Stock <b className="ml-2">209 (81.3%)</b></p><p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />Low Stock <b className="ml-2">8 (3.1%)</b></p><p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-red-500" />Out of Stock <b className="ml-2">5 (1.9%)</b></p><p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-slate-300" />Other / N/A <b className="ml-2">35 (13.6%)</b></p></div></div></div><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><h3 className="text-xs font-extrabold text-blue-700">Stock Trend (Last 6 Months)</h3><button type="button" onClick={() => setNotice('Smart stock trend report opened.')} className="text-[10px] font-bold text-blue-600">View Report</button></div><div className="mt-4 flex h-32 items-end gap-2 border-b border-l border-slate-200 px-2">{trendValues.map((value, index) => <div key={value} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span className="text-[8px] font-bold text-slate-600">{value.toLocaleString()}</span><div className="w-3 rounded-t bg-emerald-600" style={{ height: `${(value / 5842) * 78}%` }} /><span className="text-[8px] text-slate-500">{['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May'][index]}</span></div>)}</div></div><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><h3 className="text-xs font-extrabold text-blue-700">Stock by Category (Top 5)</h3><button type="button" onClick={() => setNotice('All category inventory details opened.')} className="text-[10px] font-bold text-blue-600">View All</button></div><div className="mt-4 space-y-3 text-[10px]">{categoryRows.map(([label, quantity, value], index) => <div key={label}><div className="flex justify-between"><span>{label}</span><b>{quantity}</b><span>{value}</span></div><div className="mt-1 h-1 rounded bg-slate-100"><div className={`h-1 rounded ${index === 0 ? 'bg-emerald-600' : index === 1 ? 'bg-blue-600' : 'bg-slate-400'}`} style={{ width: `${Math.max(14, 100 - index * 17)}%` }} /></div></div>)}</div></div></section>
    <section className="grid gap-4 xl:grid-cols-[1.5fr_0.75fr]"><div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between p-4"><h3 className="text-xs font-extrabold text-blue-700">Recent Stock Movements</h3><button type="button" onClick={() => setNotice('Complete stock movement history opened.')} className="text-[10px] font-bold text-blue-600">View All</button></div><DataTable headings={['Date & Time', 'Reference', 'Type', 'Item', 'Quantity', 'Warehouse', 'Performed By']} rows={movements}>{(movement) => <><td className="px-2 py-2">{movement[0]}</td><td className={`px-2 py-2 font-bold ${movement[2] === 'Receive' ? 'text-emerald-700' : 'text-red-600'}`}>{movement[1]}</td><td className="px-2 py-2">{movement[2]}</td><td className="px-2 py-2 font-semibold">{movement[3]}</td><td className="px-2 py-2 font-bold text-emerald-700">{movement[4]}</td><td className="px-2 py-2">{warehouse}</td><td className="px-2 py-2">Kebede Worku</td></>}</DataTable></div><div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between p-4"><h3 className="text-xs font-extrabold text-amber-600">Low Stock Alerts</h3><button type="button" onClick={onLowStock} className="text-[10px] font-bold text-blue-600">View All</button></div><DataTable headings={['Item', 'Current Stock', 'Min. Level', 'Status']} rows={lowAlerts}>{(alert) => <><td className="px-2 py-2 font-semibold">{alert[0]}</td><td className="px-2 py-2 font-bold text-amber-600">{alert[1]}</td><td className="px-2 py-2">{alert[2]}</td><td className="px-2 py-2"><span className={`rounded px-2 py-1 text-[9px] font-bold ${alert[3] === 'Out of Stock' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700'}`}>{alert[3]}</span></td></>}</DataTable><button type="button" onClick={onLowStock} className="m-3 w-[calc(100%-1.5rem)] rounded-lg border border-blue-200 py-2 text-[10px] font-bold text-blue-700">Go to Low Stock Items →</button></div></section>
    <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-5"><StatCard title="Total Received (This Month)" value="1,245" subtitle="+12.5% vs Last Month" icon={PackageOpen} tone="text-blue-600" /><StatCard title="Total Issued (This Month)" value="873" subtitle="+8.3% vs Last Month" icon={PackageCheck} tone="text-red-600" /><StatCard title="Stock Turnover Rate" value="1.38" subtitle="Good" icon={Warehouse} tone="text-emerald-600" /><StatCard title="Inventory Accuracy" value="98.6%" subtitle="Excellent" icon={CheckCircle2} tone="text-purple-600" /><StatCard title="Last Stock Count" value="10 May 2025" subtitle="2 days ago" icon={CalendarDays} tone="text-amber-600" /></section>
    {notice && <p className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700">{notice}</p>}
  </div>;
}

function StorekeeperFooter() {
  return <footer className="mx-auto flex w-full max-w-[1180px] flex-col gap-2 border-t border-slate-200 px-5 pb-5 pt-4 text-[10px] text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-7">
    <span>(c) 2025 BDU Smart Store Management System</span>
    <span className="font-semibold text-slate-600">Main Store · Storekeeper Portal</span>
  </footer>;
}

export default function StorekeeperDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeNav, setActiveNavState] = useState('Dashboard');
  const setActiveNav = (nextNav) => {
    if (['Material Returns', 'Loss Reports', 'Stock Edit Approvals'].includes(nextNav)) {
      setSidebarOpen(false);
      setActiveNavState(nextNav);
      return;
    }
    setActiveNavState(nextNav);
    setSidebarOpen(false);
  };
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
    /*
    <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div className="flex items-center gap-4"><Menu className="h-5 w-5" /><div><h1 className="text-xl font-extrabold text-[#102b50]">{activeNav === 'Dashboard' ? 'Storekeeper Dashboard' : activeNav}</h1><p className="text-[11px] text-slate-500">Welcome back, {displayName}!</p></div></div><div className="flex items-center gap-5"><div className="hidden items-center gap-2 text-[10px] sm:flex"><CalendarDays className="h-4 w-4" /><b>May 11, 2025</b><span className="text-slate-400">Sunday</span></div><div className="relative"><button type="button" onClick={() => setNotificationsOpen((value) => !value)} className="relative rounded-lg p-1.5 hover:bg-slate-100" aria-label="Open notifications"><Bell className="h-5 w-5" /><span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">4</span></button>{notificationsOpen && <div className="absolute right-0 top-10 z-20 w-64 rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-xl"><p className="font-bold">Notifications</p><p className="mt-2 rounded-lg bg-blue-50 p-2 text-slate-600">4 stock updates need your attention.</p></div>}</div><div className="relative border-l border-slate-200 pl-4"><button type="button" onClick={() => setProfileOpen((value) => !value)} className="flex items-center gap-2 rounded-lg p-1 hover:bg-slate-100"><div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-slate-200">{avatar ? <img src={avatar} alt="Profile" className="h-full w-full object-cover" /> : <Users className="h-4 w-4 text-slate-500" />}</div><div className="hidden text-left text-[10px] sm:block"><p className="font-bold">{displayName}</p><p className="text-slate-500">Storekeeper</p></div><ChevronDown className="h-4 w-4" /></button>{profileOpen && <div className="absolute right-0 top-12 z-20 w-40 rounded-xl border border-slate-200 bg-white p-2 text-xs shadow-xl"><button type="button" onClick={handleLogout} className="f [truncated]
    */
  const [pending, setPending] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [liveData, setLiveData] = useState({ inventory: [], lowStock: [], transactions: [], activity: [], notifications: [], adjustments: [], totals: {} });
  const [loading, setLoading] = useState(true);
  const displayName = user?.name || 'Storekeeper';
  useEffect(() => {
    const addAdjustment = (event) => {
      if (!event.detail) return;
      setLiveData((current) => ({ ...current, adjustments: [event.detail, ...current.adjustments] }));
    };
    const updateUnitCost = (event) => {
      const { itemId, unitCost } = event.detail || {};
      if (!itemId) return;
      setLiveData((current) => ({ ...current, inventory: current.inventory.map((entry) => entry.item?._id === itemId ? { ...entry, item: { ...entry.item, unitCost } } : entry) }));
    };
    window.addEventListener('bdu:stock-adjustment-requested', addAdjustment);
    window.addEventListener('bdu:unit-cost-updated', updateUnitCost);
    return () => {
      window.removeEventListener('bdu:stock-adjustment-requested', addAdjustment);
      window.removeEventListener('bdu:unit-cost-updated', updateUnitCost);
    };
  }, []);
  useEffect(() => {
    let active = true;
    Promise.all([api.get('/requests/storekeeper-queue'), inventoryService.getInventory({ sort: 'recent' }), reportService.summary(), notificationService.list()]).then(([requestsResponse, inventoryResponse, reportResponse, notificationsResponse]) => {
      if (!active) return;
      const requests = requestsResponse.data?.data || [];
      const inventory = inventoryResponse.data?.data || [];
      const report = reportResponse.data?.data || {};
      setPending(requests.map((request) => [
        request.requestId,
        request.requester?.name || 'Requester',
        request.items?.[0]?.item?.name || 'Material',
        String(request.quantitySummary?.remainingQuantity || 0),
        request.requestDate ? new Date(request.requestDate).toLocaleDateString() : '-',
        request.requiredDate ? new Date(request.requiredDate).toLocaleDateString() : '-',
        request.status === 'assigned' ? 'Pending' : request.status,
        request.priority || 'Medium',
        request._id,
        request.items?.[0]?._id,
        request.items?.[0]?.item?.materialType || 'consumable',
        request.items?.[0]?.item?.assetId || '',
        request.requestDate,
        request.requiredDate,
      ]));
      setLiveData((current) => ({ ...current, inventory, lowStock: report.lowStock || inventory.filter((entry) => entry.quantityOnHand <= entry.reorderLevel), transactions: report.transactions || [], activity: report.activity || [], notifications: notificationsResponse.data?.data || [], totals: report.summary || {} }));
    }).catch((error) => { if (active) setLoadError(error.response?.data?.message || 'Unable to load Storekeeper dashboard data.'); }).finally(() => { if (active) setLoading(false); });
    inventoryService.getAdjustments().then(({ data }) => {
      if (active) setLiveData((current) => ({ ...current, adjustments: data?.data || [] }));
    }).catch(() => {
      if (active) setLiveData((current) => ({ ...current, adjustments: [] }));
    });
    return () => { active = false; };
  }, []);
  const handleLogout = () => { logout(); navigate('/login'); };
  const liveStockItems = liveData.inventory.map((entry) => [entry.item?.name || 'Unknown item', String(entry.quantityOnHand || 0), '0', String(entry.quantityOnHand || 0), entry.quantityOnHand <= entry.reorderLevel ? 'Low' : 'Good']);
  const liveIssuedItems = liveData.transactions.filter((transaction) => transaction.transactionType === 'out').slice(0, 5).map((transaction) => [transaction.documentNumber || transaction.transactionNumber || '-', transaction.reference?.requestCode || '-', transaction.item?.name || 'Unknown item', String(transaction.quantity || 0), transaction.transactionDate ? new Date(transaction.transactionDate).toLocaleDateString() : '-']);
  const liveReceivingTransactions = liveData.transactions.filter((transaction) => ['in', 'return'].includes(transaction.transactionType)).slice(0, 5);
  const liveLowStockRows = liveData.lowStock.map((entry) => [entry.item?.code || '-', entry.item?.name || 'Unknown item', entry.item?.category?.name || 'Uncategorized', entry.item?.unit || '-', entry.quantityOnHand || 0, entry.minimumStock ?? entry.reorderLevel ?? 0, entry.reorderLevel || 0, entry.location || 'Unassigned', entry.lastUpdated]);
  const liveCountRows = liveData.inventory.map((entry) => [entry.item?.code || '-', entry.item?.name || 'Unknown item', entry.item?.unit || '-', entry.quantityOnHand || 0, entry.quantityOnHand || 0, entry.item?._id, entry.item?.category?.name || 'Uncategorized', entry.location || 'Main Store']);
  const liveManagedRows = liveData.inventory.map((entry) => [entry.item?.code || '-', entry.item?.name || 'Unknown item', entry.item?.category?.name || 'Uncategorized', entry.item?.unit || '-', entry.quantityOnHand || 0, Number(entry.item?.unitCost || 0), entry.quantityOnHand <= 0 ? 'Out of Stock' : entry.quantityOnHand <= entry.reorderLevel ? 'Low Stock' : 'In Stock', entry.reorderLevel || 0, entry.item?._id, entry.item?.imageUrl || '']);
  const liveReceivingRows = liveReceivingTransactions.map((transaction) => [transaction.transactionNumber || transaction.documentNumber || '-', transaction.reference?.requestCode || '-', transaction.item?.name || 'Unknown item', '-', transaction.quantity || 0, transaction.transactionDate ? new Date(transaction.transactionDate).toLocaleDateString() : '-', 'Recorded']);
  const liveLowStockCount = liveData.lowStock.length;
  const liveUnreadCount = liveData.notifications.filter((notification) => !notification.read).length;
  const liveActivities = liveData.activity.map((entry) => [entry.action || 'Activity', entry.entity || 'Operational activity', entry.entityId || entry._id, formatDateTime(entry.createdAt), 'bg-slate-50 text-slate-700']);

  if (['Material Returns', 'Loss Reports', 'Stock Edit Approvals'].includes(activeNav)) {
    return <StorekeeperLifecycleWorkspace activeNav={activeNav} displayName={displayName} onNavigate={setActiveNav} onLogout={handleLogout} />;
  }

  return <div className="storekeeper-shell flex min-h-screen bg-[#f8fbff] text-slate-800">
    <aside className={`${sidebarOpen ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-40 w-48 shrink-0 flex-col bg-[#062b58] text-white lg:static lg:flex`}>
      <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4"><div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1"><img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" /></div><div><p className="text-[11px] font-bold">BDU Smart Store</p><p className="text-[10px] text-blue-100">Management System</p></div></div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5">{navItems.map(([label, Icon]) => <button key={label} type="button" onClick={() => setActiveNav(label)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${activeNav === label ? 'bg-[#1976df] text-white shadow-sm' : 'text-blue-50 hover:bg-white/10'}`}><Icon className="h-4 w-4 shrink-0" />{label}{label === 'Assigned Requests' && <span className="ml-auto rounded-full bg-blue-500 px-2 py-0.5 text-[10px]">{pending.length}</span>}{label === 'Low Stock Items' && <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[10px]">{liveLowStockCount}</span>}{label === 'Notifications' && <span className="ml-auto rounded-full bg-blue-500 px-2 py-0.5 text-[10px]">{liveUnreadCount}</span>}</button>)}</nav>
      <div className="mx-3 mb-5 border-t border-white/15 pt-3"><p className="px-2 text-[9px] text-blue-200/70">BDU Smart Store · v1.0</p><button type="button" onClick={handleLogout} className="mt-3 flex items-center gap-3 px-2 text-[11px] font-semibold text-white hover:text-blue-200"><LogOut className="h-4 w-4" />Logout</button></div>
    </aside>
    <button type="button" aria-label="Open sidebar" onClick={() => setSidebarOpen(true)} className="fixed left-4 top-5 z-30 rounded-lg border border-slate-200 bg-white p-2 shadow-sm lg:hidden"><Menu className="h-5 w-5" /></button>
    <main className="min-w-0 flex-1">
      <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div className="flex items-center gap-4"><Menu className="h-5 w-5" /><div><h1 className="text-xl font-extrabold text-[#102b50]">{activeNav === 'Dashboard' ? 'Storekeeper Dashboard' : activeNav}</h1><p className="text-[11px] text-slate-500">Welcome back, {displayName}!</p></div></div><div className="flex items-center gap-5"><div className="hidden items-center gap-2 text-[10px] sm:flex"><CalendarDays className="h-4 w-4" /><b>May 11, 2025</b><span className="text-slate-400">Sunday</span></div><div className="relative"><button type="button" onClick={() => setNotificationsOpen((value) => !value)} className="relative rounded-lg p-1.5 hover:bg-slate-100" aria-label="Open notifications"><Bell className="h-5 w-5" /><span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">4</span></button>{notificationsOpen && <div className="absolute right-0 top-10 z-20 w-64 rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-xl"><p className="font-bold">Notifications</p><p className="mt-2 rounded-lg bg-blue-50 p-2 text-slate-600">4 stock updates need your attention.</p></div>}</div><div className="relative border-l border-slate-200 pl-4"><button type="button" onClick={() => setProfileOpen((value) => !value)} className="flex items-center gap-2 rounded-lg p-1 hover:bg-slate-100"><ClerkProfileAvatar displayName={displayName} profileLabel="Storekeeper" storageKey={STOREKEEPER_PROFILE_PHOTO_KEY} updatedEvent={STOREKEEPER_PHOTO_UPDATED_EVENT} className="h-8 w-8 border-blue-200" /><div className="hidden text-left text-[10px] sm:block"><p className="font-bold">{displayName}</p><p className="text-slate-500">Storekeeper</p></div><ChevronDown className="h-4 w-4" /></button>{profileOpen && <div className="absolute right-0 top-12 z-20 w-40 rounded-xl border border-slate-200 bg-white p-2 text-xs shadow-xl"><button type="button" onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-slate-50"><LogOut className="h-4 w-4" />Logout</button></div>}</div></div></header>
      {loadError && <div className="mx-auto max-w-[1180px] rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{loadError}</div>}
      {activeNav === 'Dashboard' && liveData.adjustments.length > 0 && <section className="mx-auto max-w-[1180px] overflow-hidden rounded-xl border border-amber-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-amber-100 bg-amber-50 px-4 py-3"><div><h2 className="text-xs font-extrabold text-slate-900">Stock edit requests</h2><p className="mt-1 text-[10px] text-slate-600">Catalog quantities stay unchanged until all three checks are complete.</p></div><button type="button" onClick={() => navigate('/stock-adjustments')} className="rounded border border-amber-300 bg-white px-3 py-1.5 text-[10px] font-bold text-amber-900">View workflow</button></div><div className="divide-y divide-slate-100">{liveData.adjustments.slice(0, 3).map((adjustment) => <div key={adjustment._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[10px]"><span className="font-bold text-slate-800">{adjustment.item?.name || 'Catalog item'} <span className="font-normal text-slate-500">({adjustment.adjustmentCode})</span></span><span className="text-slate-600">{adjustment.baseQuantity} → {adjustment.requestedQuantity} {adjustment.item?.unit || ''}</span><span className="rounded bg-amber-100 px-2 py-1 font-bold text-amber-800">{adjustment.status.replaceAll('_', ' ')}</span></div>)}</div></section>}
      {activeNav === 'Issue Items' ? <IssueItemsView requests={pending} onIssue={async (requestId, itemId, quantity) => { setPending((items) => items.filter(([id]) => id !== requestId)); if (!itemId || !quantity) return; setLiveData((current) => { const inventory = current.inventory.map((entry) => entry.item?._id === itemId ? { ...entry, quantityOnHand: Math.max(0, Number(entry.quantityOnHand || 0) - quantity) } : entry); return { ...current, inventory, lowStock: inventory.filter((entry) => Number(entry.quantityOnHand || 0) <= Number(entry.reorderLevel || 0)) }; }); }} onCancel={() => setActiveNav('Dashboard')} /> : activeNav === 'Assigned Requests' ? <AssignedRequestsInteractiveView requests={pending} onIssue={() => setActiveNav('Issue Items')} onCancel={() => setActiveNav('Dashboard')} /> : activeNav === 'Receive Items' ? <ReceiveItemsView transactions={liveReceivingRows} onCancel={() => setActiveNav('Dashboard')} /> : activeNav === 'Profile' ? <ProfileView displayName={displayName} activities={liveActivities} onCancel={() => setActiveNav('Dashboard')} /> : activeNav === 'Notifications' ? <StorekeeperNotificationsView onCancel={() => setActiveNav('Dashboard')} /> : activeNav === 'Stock Management' ? <StockManagementView items={liveManagedRows} onStockUpdated={(itemId, quantity) => setLiveData((current) => ({ ...current, inventory: current.inventory.map((entry) => entry.item?._id === itemId ? { ...entry, quantityOnHand: quantity } : entry), lowStock: current.lowStock.map((entry) => entry.item?._id === itemId ? { ...entry, quantityOnHand: quantity } : entry) }))} onCancel={() => setActiveNav('Dashboard')} /> : activeNav === 'Stock Count' ? <StockCountView countRows={liveCountRows} onCancel={() => setActiveNav('Dashboard')} /> : activeNav === 'Reports' ? <ReportsView onCancel={() => setActiveNav('Dashboard')} /> : activeNav === 'Low Stock Items' ? <LowStockItemsView liveItems={liveLowStockRows} onCancel={() => setActiveNav('Dashboard')} /> : activeNav === 'Inventory Overview' ? <InventoryOverviewView inventory={liveData.inventory} lowStock={liveData.lowStock} transactions={liveData.transactions} onCancel={() => setActiveNav('Dashboard')} onLowStock={() => setActiveNav('Low Stock Items')} /> : <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
        {loading ? <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">Loading live Storekeeper data...</div> : <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"><StatCard title="Assigned Requests" value={pending.length} subtitle="To Be Issued" icon={ClipboardList} tone="text-blue-600" /><StatCard title="Issued This Month" value={liveData.totals.issuedQuantity || 0} subtitle="Issued quantities" icon={PackageCheck} tone="text-emerald-600" /><StatCard title="Stock Items" value={liveData.inventory.length} subtitle="Consumable SKUs" icon={Package} tone="text-purple-600" /><StatCard title="Low Stock Items" value={liveLowStockCount} subtitle="Needs attention" icon={TriangleAlert} tone="text-amber-600" /><StatCard title="Unread Notifications" value={liveUnreadCount} subtitle="Requires review" icon={Bell} tone="text-cyan-600" /></section>}
        <section className="grid gap-4 xl:grid-cols-[1.4fr_0.75fr_1fr]">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><h2 className="text-xs font-extrabold">Assigned Requests</h2><button type="button" onClick={() => setActiveNav('Assigned Requests')} className="text-[10px] font-bold text-blue-600">View All {'->'}</button></div><div className="mt-3"><DataTable headings={['Request ID', 'Requested By', 'Item', 'Qty', 'Priority', 'Action']} rows={pending}>{(row) => <><td className="px-2 py-2 font-semibold">{row[0]}</td><td className="px-2 py-2">{row[1]}</td><td className="px-2 py-2">{row[2]}</td><td className="px-2 py-2">{row[3]}</td><td className="px-2 py-2"><Priority value={row[4]} /></td><td className="px-2 py-2"><button type="button" onClick={() => setActiveNav('Issue Items')} className="rounded bg-blue-600 px-3 py-1 text-[9px] font-bold text-white">Open issue workflow</button></td></>}</DataTable></div></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="text-xs font-extrabold">Issue Summary (This Month)</h2><div className="mt-5"><IssueSummary issuedQuantity={liveData.totals.issuedQuantity || 0} transactions={liveData.totals.transactionCount || 0} inventoryCount={liveData.inventory.length} lowStockCount={liveLowStockCount} /></div></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="text-xs font-extrabold">Stock Status Overview</h2><div className="mt-5"><StockDonut inventory={liveData.inventory} lowStock={liveData.lowStock} /></div><p className="mt-5 text-right text-[10px] font-semibold text-slate-500">Live consumable SKUs</p></div>
        </section>
        <section className="grid gap-4 xl:grid-cols-[1fr_1.25fr_0.8fr]">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><h2 className="text-xs font-extrabold">Recent Issued Items</h2><button type="button" onClick={() => setActiveNav('Issue Items')} className="text-[10px] font-bold text-blue-600">View All {'->'}</button></div><div className="mt-3">{liveIssuedItems.length ? <DataTable headings={['Issue ID', 'Request ID', 'Item', 'Qty Issued', 'Date']} rows={liveIssuedItems}>{(row) => row.map((value, index) => <td key={`${value}-${index}`} className="px-2 py-2">{value}</td>)}</DataTable> : <p className="py-8 text-center text-[10px] text-slate-500">No issuance transactions recorded.</p>}</div></div>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><h2 className="text-xs font-extrabold">Stock Overview (Top Items)</h2><button type="button" onClick={() => setActiveNav('Inventory Overview')} className="text-[10px] font-bold text-blue-600">View All {'->'}</button></div><div className="mt-3">{liveStockItems.length ? <DataTable headings={['Item', 'In Stock', 'Reserved', 'Available', 'Status']} rows={liveStockItems}>{(row) => <><td className="px-2 py-2">{row[0]}</td><td className="px-2 py-2">{row[1]}</td><td className="px-2 py-2">{row[2]}</td><td className="px-2 py-2">{row[3]}</td><td className="px-2 py-2"><StockStatus value={row[4]} /></td></>}</DataTable> : <p className="py-8 text-center text-[10px] text-slate-500">No inventory records available.</p>}</div></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="text-xs font-extrabold">Quick Actions</h2><div className="mt-4 space-y-2">{[['Issue Items', PackageCheck, 'text-blue-700 bg-blue-50'], ['Receive Items', PackageOpen, 'text-emerald-700 bg-emerald-50'], ['Stock Count', ClipboardList, 'text-purple-700 bg-purple-50'], ['Stock Report', FileSpreadsheet, 'text-amber-700 bg-amber-50']].map(([label, Icon, tone]) => <button key={label} type="button" onClick={() => setActiveNav(label)} className={`flex w-full items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 text-left text-[10px] font-bold ${tone}`}><Icon className="h-4 w-4" /><span className="flex-1">{label}</span><span>{'->'}</span></button>)}</div></div>
        </section>
        <SmartCopilotPanel
          currentUser={{ ...user, role: 'Storekeeper' }}
          telemetryMetrics={{ lowStockCount: liveLowStockCount, readyToIssue: pending.length }}
          realtimeEventCount={liveReceivingTransactions.length}
          onAction={() => setActiveNav('Low Stock Items')}
        />
      </div>}
      <StorekeeperFooter />
    </main>
  </div>;
}
