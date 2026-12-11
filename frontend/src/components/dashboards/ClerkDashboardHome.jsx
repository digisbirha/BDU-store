import { useEffect, useState } from 'react';
import { Bell, CalendarDays, ClipboardCheck, FileText, LayoutDashboard, LogOut, Menu, Printer, RefreshCw, UserRound, Users } from 'lucide-react';
import dashboardService from '../../services/dashboardService';
import bduLogo from '../../assets/logo.png';
import ClerkProfileAvatar from './ClerkProfileAvatar';
import useNotifications from '../../hooks/useNotifications';

const navItems = [
  ['Dashboard', LayoutDashboard], ['Record Requests', FileText], ['Stock Edit Approvals', ClipboardCheck], ['Issue Documents', FileText],
  ['Transactions', RefreshCw], ['Documents & Files', FileText], ['Reports', FileText],
  ['Request History', RefreshCw], ['Users Directory', Users], ['Profile', UserRound], ['Settings', FileText], ['Notifications', FileText],
];

const formatDate = (value) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : 'Loading...';

function StatCard({ label, value, tone }) {
  return <article className={`rounded-xl border bg-white p-4 shadow-sm ${tone}`}><p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-3 text-3xl font-extrabold text-slate-900">{value ?? '...'}</p></article>;
}

function ProgressRing({ label, value, total, color }) {
  const percentage = total ? Math.min(100, Math.round((Number(value || 0) / total) * 100)) : 0;
  const circumference = 2 * Math.PI * 29;
  return <div className="flex items-center gap-3"><div className="relative h-[76px] w-[76px] shrink-0"><svg viewBox="0 0 76 76" className="h-full w-full -rotate-90"><circle cx="38" cy="38" r="29" fill="none" stroke="#e2e8f0" strokeWidth="7" /><circle cx="38" cy="38" r="29" fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference - (circumference * percentage) / 100} /></svg><b className="absolute inset-0 flex items-center justify-center text-sm text-slate-800">{percentage}%</b></div><div><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 text-xl font-extrabold text-slate-900">{value ?? 0}</p><p className="text-[10px] text-slate-500">of {total} requests</p></div></div>;
}

function StageBars({ stages, total }) {
  return <div className="space-y-3">{stages.map(([label, value, color]) => { const percentage = total ? Math.max(5, Math.round((Number(value || 0) / total) * 100)) : 5; return <div key={label}><div className="mb-1 flex items-center justify-between gap-3 text-[10px]"><span className="font-semibold text-slate-600">{label}</span><b className="text-slate-900">{value ?? 0}</b></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, percentage)}%` }} /></div></div>; })}</div>;
}

export default function ClerkDashboardHome({ displayName, onNavigate, onLogout }) {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const { unreadCount } = useNotifications({ limit: 1 });

  const loadDashboard = async () => {
    setRefreshing(true);
    try {
      const { data } = await dashboardService.clerk();
      setDashboard(data.data);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load dashboard data.');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadDashboard(); }, 0);
    const refreshTimer = window.setInterval(() => { void loadDashboard(); }, 60000);
    return () => { window.clearTimeout(timer); window.clearInterval(refreshTimer); };
  }, []);

  const totals = dashboard?.totals || {};
  const cards = [
    ['Total Requests', totals.totalRequests, 'border-blue-200'],
    ['Pending Verification', totals.pendingVerification, 'border-amber-200'],
    ['Awaiting Head Approval', totals.awaitingHeadApproval, 'border-indigo-200'],
    ['Approved', totals.approved, 'border-emerald-200'],
    ['Rejected', totals.rejected, 'border-rose-200'],
    ['Completed', totals.completed, 'border-teal-200'],
    ['Notifications', totals.notifications, 'border-sky-200'],
  ];
  const totalRequests = Number(totals.totalRequests) || 0;
  const workflowStages = [
    ['Pending verification', totals.pendingVerification, 'bg-amber-400'],
    ['Awaiting approval', totals.awaitingHeadApproval, 'bg-indigo-500'],
    ['Approved', totals.approved, 'bg-emerald-500'],
    ['Completed', totals.completed, 'bg-teal-500'],
  ];
  const transactionBars = (dashboard?.recentTransactions || []).slice(0, 7).reverse().map((transaction) => ({ ...transaction, quantity: Math.max(1, Number(transaction.quantity) || 0) }));
  const maxTransactionQuantity = Math.max(1, ...transactionBars.map((transaction) => Number(transaction.quantity) || 0));

  const printDashboard = () => {
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) {
      setError('Allow pop-ups to print the Clerk dashboard report.');
      return;
    }
    const rows = (dashboard?.recentTransactions || []).map((transaction) => `<tr><td>${transaction.item?.name || 'Unknown item'}</td><td>${transaction.issuedTo?.name || 'Requester'}</td><td>${transaction.quantity || 0}</td><td>${formatDate(transaction.transactionDate)}</td></tr>`).join('');
    const summary = cards.map(([label, value]) => `<div><b>${label}</b><span>${value ?? 0}</span></div>`).join('');
    printWindow.document.write(`<html><head><title>Clerk Dashboard Report</title><style>body{font-family:Arial,sans-serif;color:#102b50;margin:36px;font-size:12px}header{text-align:center;border-bottom:2px solid #102b50;padding-bottom:16px}h1{font-size:20px;margin:6px}h2{font-size:14px;margin-top:28px}.meta{display:flex;justify-content:space-between;color:#64748b;margin:16px 0}.summary{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.summary div{border:1px solid #cbd5e1;padding:12px}.summary span{display:block;font-size:22px;font-weight:bold;margin-top:6px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#e2e8f0}.footer{margin-top:50px;border-top:1px solid #cbd5e1;padding-top:10px;color:#64748b}</style></head><body><header><div>BAHIR DAR UNIVERSITY</div><h1>BDU SMART STORE</h1><div>CLERK OPERATIONS DASHBOARD REPORT</div></header><div class="meta"><span>Clerk: ${displayName}</span><span>Generated: ${formatDate(dashboard?.generatedAt)}</span></div><section class="summary">${summary}</section><h2>Recent Issued Transactions</h2><table><thead><tr><th>Item</th><th>Issued To</th><th>Quantity</th><th>Date</th></tr></thead><tbody>${rows || '<tr><td colspan="4">No recent transactions</td></tr>'}</tbody></table><div class="footer">Generated by BDU Smart Store Management System</div></body></html>`);
    let printed = false;
    const startPrint = () => {
      if (printed) return;
      printed = true;
      printWindow.focus();
      printWindow.print();
    };
    printWindow.addEventListener('load', startPrint, { once: true });
    printWindow.document.close();
    window.setTimeout(startPrint, 500);
  };

  return <div className="flex min-h-screen bg-[#f4f8fc] text-slate-800">
    <aside className="hidden w-56 shrink-0 flex-col bg-[#062b58] text-white lg:flex">
      <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4"><div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1"><img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" /></div><div><p className="text-[11px] font-bold">BDU Smart Store</p><p className="text-[10px] text-blue-100">Management System</p></div></div>
      <nav className="flex-1 space-y-1 px-2 py-5">{navItems.map(([label, Icon]) => <button key={label} type="button" onClick={() => onNavigate(label)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === 'Dashboard' ? 'bg-[#1976df] text-white shadow-sm' : 'text-blue-50 hover:bg-white/10'}`}><Icon className="h-4 w-4" />{label}</button>)}</nav>
      <button type="button" onClick={onLogout} className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold"><LogOut className="h-4 w-4" />Logout</button>
    </aside>
    <main className="min-w-0 flex-1">
      <header className="flex min-h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div className="flex min-w-0 items-center gap-3"><button type="button" aria-label="Open Clerk navigation" title="Open navigation" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu className="h-5 w-5 text-slate-500" /></button><div className="min-w-0"><p className="truncate text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700">Clerk operations</p><h1 className="truncate text-xl font-extrabold text-[#102b50]">Dashboard</h1><p className="truncate text-[11px] text-slate-500">Welcome back, {displayName}.</p></div></div><div className="flex shrink-0 items-center gap-2"><div className="hidden items-center gap-2 text-[10px] text-slate-600 sm:flex"><CalendarDays className="h-4 w-4" />{formatDate(dashboard?.generatedAt)}</div><button type="button" onClick={() => onNavigate('Notifications')} aria-label="Open notifications" title="Open notifications" className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"><Bell className="h-4 w-4" />{unreadCount > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">{unreadCount}</span>}</button><button type="button" onClick={printDashboard} className="hidden items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-[10px] font-bold text-blue-700 hover:bg-blue-100 sm:inline-flex"><Printer className="h-4 w-4" />Print report</button><ClerkProfileAvatar displayName={displayName} /></div></header>
      <div className="mx-auto max-w-7xl space-y-5 p-5 lg:p-8">{error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}<section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Work overview</p><h2 className="mt-1 text-lg font-extrabold text-slate-900">Today at a glance</h2><p className="mt-1 text-xs text-slate-500">Monitor request handling, approvals, transactions, and notifications.</p></div><button type="button" onClick={() => void loadDashboard()} disabled={refreshing} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />Refresh data</button></div><div className="mt-5 grid gap-4 xl:grid-cols-[1.1fr_1fr_1.1fr]"><div className="rounded-xl border border-slate-100 bg-[#f8fbff] p-4"><div className="flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Workflow health</p><h3 className="mt-1 text-sm font-extrabold text-slate-900">Request completion</h3></div><span className="rounded-full bg-white px-2 py-1 text-[9px] font-bold text-slate-500">Live</span></div><div className="mt-4 grid gap-4 sm:grid-cols-2"><ProgressRing label="Approved" value={totals.approved} total={totalRequests} color="#10b981" /><ProgressRing label="Completed" value={totals.completed} total={totalRequests} color="#0d9488" /></div></div><div className="rounded-xl border border-slate-100 bg-white p-4"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-700">Request pipeline</p><h3 className="mt-1 text-sm font-extrabold text-slate-900">Where work is waiting</h3><div className="mt-5"><StageBars stages={workflowStages} total={totalRequests} /></div></div><div className="rounded-xl border border-slate-100 bg-white p-4"><div className="flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Issue activity</p><h3 className="mt-1 text-sm font-extrabold text-slate-900">Recent quantities issued</h3></div><span className="text-[10px] font-semibold text-slate-400">Last {transactionBars.length || 0}</span></div><div className="mt-5 flex h-28 items-end gap-2">{transactionBars.length ? transactionBars.map((transaction, index) => { const quantity = Number(transaction.quantity) || 0; const height = Math.max(10, Math.round((quantity / maxTransactionQuantity) * 100)); return <div key={transaction._id || index} className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-1"><span className="text-[9px] font-bold text-teal-700 opacity-0 transition-opacity group-hover:opacity-100">{quantity}</span><div className="w-full rounded-t-md bg-teal-500 transition-all group-hover:bg-teal-600" style={{ height: `${height}%` }} title={`${quantity} issued`} /><span className="w-full truncate text-center text-[8px] text-slate-400">{formatDate(transaction.transactionDate).split(' ')[0]}</span></div>; }) : <p className="self-center text-[10px] text-slate-500">No issue activity recorded yet.</p>}</div></div></div><div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value, tone]) => <StatCard key={label} label={label} value={value} tone={tone} />)}</div></section>
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Activity register</p><h2 className="mt-1 text-lg font-extrabold text-slate-900">Recent issued transactions</h2></div><span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-600">{dashboard?.recentTransactions?.length || 0} records</span></div><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-xs"><thead className="bg-slate-50 text-slate-600"><tr>{['Item', 'Issued to', 'Quantity', 'Date'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{(dashboard?.recentTransactions || []).map((transaction) => <tr key={transaction._id} className="border-t border-slate-100"><td className="px-3 py-3 font-semibold">{transaction.item?.name || 'Unknown item'}</td><td className="px-3 py-3">{transaction.issuedTo?.name || 'Requester'}</td><td className="px-3 py-3">{transaction.quantity || 0}</td><td className="px-3 py-3 text-slate-500">{formatDate(transaction.transactionDate)}</td></tr>)}{!dashboard?.recentTransactions?.length && <tr><td colSpan="4" className="px-3 py-8 text-center text-slate-500">No recent transactions.</td></tr>}</tbody></table></div></section>
      </div>
    </main>
  </div>;
}
