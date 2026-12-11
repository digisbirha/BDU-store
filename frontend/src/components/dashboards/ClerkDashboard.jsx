import { useEffect, useState } from 'react';
import { CalendarDays, ClipboardCheck, FileText, LayoutDashboard, LogOut, Menu, PackageCheck, RefreshCw, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import dashboardService from '../../services/dashboardService';
import bduLogo from '../../assets/logo.png';
import ClerkRecordRequestsShell from './ClerkRecordRequestsShell';
import ClerkDashboardHome from './ClerkDashboardHome';

const navItems = [
  ['Dashboard', LayoutDashboard], ['Record Requests', FileText], ['Stock Edit Approvals', ClipboardCheck], ['Issue Documents', FileText],
  ['Transactions', RefreshCw], ['Documents & Files', FileText], ['Reports', FileText],
  ['Material Returns', PackageCheck],
  ['Request History', RefreshCw], ['Users Directory', Users], ['Settings', FileText], ['Notifications', FileText],
];
const modes = { 'Record Requests': 'requests', 'Stock Edit Approvals': 'adjustments', 'Issue Documents': 'issues', Transactions: 'transactions', 'Documents & Files': 'documents', Reports: 'reports', 'Material Returns': 'returns', 'Request History': 'history', 'Users Directory': 'users', Profile: 'profile', Settings: 'settings', Notifications: 'notifications' };
const formatDate = (value) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : 'Loading...';

function StatCard({ label, value }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-bold text-blue-700">{label}</p><p className="mt-2 text-3xl font-extrabold text-slate-900">{value ?? '...'}</p></div>;
}

function LiveClerkDashboard({ displayName, onNavigate, onLogout }) {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    dashboardService.clerk().then(({ data }) => { if (active) setDashboard(data.data); }).catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Unable to load dashboard data.'); });
    return () => { active = false; };
  }, []);
  const totals = dashboard?.totals || {};
  const cards = [['Total Requests', totals.totalRequests], ['Pending Verification', totals.pendingVerification], ['Awaiting Head Approval', totals.awaitingHeadApproval], ['Approved', totals.approved], ['Rejected', totals.rejected], ['Completed', totals.completed], ['Notifications', totals.notifications]];
  return <div className="flex min-h-screen bg-[#f8fbff] text-slate-800"><aside className="hidden w-56 shrink-0 flex-col bg-[#062b58] text-white lg:flex"><div className="flex items-center gap-3 border-b border-white/15 px-3 py-4"><div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1"><img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" /></div><div><p className="text-[11px] font-bold">BDU Smart Store</p><p className="text-[10px] text-blue-100">Management System</p></div></div><nav className="flex-1 space-y-1 px-2 py-5">{navItems.map(([label, Icon]) => <button key={label} type="button" onClick={() => onNavigate(label)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === 'Dashboard' ? 'bg-[#1976df] text-white' : 'text-blue-50 hover:bg-white/10'}`}><Icon className="h-4 w-4" />{label}</button>)}</nav><button type="button" onClick={onLogout} className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold"><LogOut className="h-4 w-4" />Logout</button></aside><main className="min-w-0 flex-1"><header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div className="flex items-center gap-4"><Menu className="h-5 w-5" /><div><h1 className="text-xl font-extrabold text-[#102b50]">Clerk Dashboard</h1><p className="text-[11px] text-slate-500">Welcome back, {displayName}.</p></div></div><div className="flex items-center gap-2 text-[10px] text-slate-600"><CalendarDays className="h-4 w-4" />{formatDate(dashboard?.generatedAt)}</div></header><div className="mx-auto max-w-7xl space-y-5 p-5 lg:p-8">{error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}<section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value]) => <StatCard key={label} label={label} value={value} />)}</section><section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-sm font-extrabold text-slate-900">Recent issued transactions</h2>{dashboard?.recentTransactions?.length ? <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-xs"><thead className="bg-slate-50"><tr>{['Item', 'Issued to', 'Quantity', 'Date'].map((heading) => <th key={heading} className="px-3 py-2">{heading}</th>)}</tr></thead><tbody>{dashboard.recentTransactions.map((transaction) => <tr key={transaction._id} className="border-t border-slate-100"><td className="px-3 py-3 font-semibold">{transaction.item?.name || 'Unknown item'}</td><td className="px-3 py-3">{transaction.issuedTo?.name || 'Requester'}</td><td className="px-3 py-3">{transaction.quantity}</td><td className="px-3 py-3">{formatDate(transaction.transactionDate)}</td></tr>)}</tbody></table></div> : <p className="mt-4 text-xs text-slate-500">No issued transactions recorded yet.</p>}</section></div></main></div>;
}

export default function ClerkDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState('Dashboard');
  const displayName = user?.name || 'Clerk';
  const handleLogout = () => { logout(); navigate('/login'); };
  const handleNavigate = (destination) => {
    setActiveNav(destination);
  };
  if (activeNav !== 'Dashboard') return <ClerkRecordRequestsShell displayName={displayName} onNavigate={handleNavigate} onLogout={handleLogout} mode={modes[activeNav]} />;
  return <ClerkDashboardHome displayName={displayName} onNavigate={handleNavigate} onLogout={handleLogout} />;
}
