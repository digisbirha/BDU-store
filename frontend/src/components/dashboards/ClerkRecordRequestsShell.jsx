import { useState } from 'react';
import { Bell, CalendarDays, ClipboardCheck, FileSpreadsheet, FileText, LayoutDashboard, LogOut, Menu, MessageCircle, PackageCheck, RefreshCw, Settings, UserRound, Users } from 'lucide-react';
import bduLogo from '../../assets/logo.png';
import useNotifications from '../../hooks/useNotifications';
import ClerkRecordTransactionView from './ClerkRecordTransactionView';
import ClerkIssueDocumentsView from './ClerkIssueDocumentsView';
import ClerkTransactionsView from './ClerkTransactionsView';
import ClerkDocumentsFilesView from './ClerkDocumentsFilesView';
import ClerkReportsView from './ClerkReportsView';
import ClerkRequestHistoryView from './ClerkRequestHistoryView';
import ClerkUsersDirectoryView from './ClerkUsersDirectoryView';
import ClerkSettingsView from './ClerkSettingsView';
import ClerkNotificationsView from './ClerkNotificationsView';
import ClerkOperationsAssistant from './ClerkOperationsAssistant';
import ClerkProfileAvatar from './ClerkProfileAvatar';
import ClerkProfileView from './ClerkProfileView';
import InventoryAdjustmentWorkflow from '../../pages/InventoryAdjustmentWorkflow';
import MaterialReturnsPage from '../../pages/MaterialReturnsPage';

const navItems = [
  ['Dashboard', LayoutDashboard], ['Record Requests', FileText], ['Stock Edit Approvals', ClipboardCheck], ['Issue Documents', FileSpreadsheet], ['Transactions', RefreshCw],
  ['Documents & Files', FileText], ['Reports', FileSpreadsheet], ['Material Returns', PackageCheck], ['Request History', RefreshCw], ['Users Directory', Users],
  ['Profile', UserRound], ['Settings', Settings], ['Notifications', Bell],
];
const views = { issues: ClerkIssueDocumentsView, transactions: ClerkTransactionsView, documents: ClerkDocumentsFilesView, reports: ClerkReportsView, history: ClerkRequestHistoryView, users: ClerkUsersDirectoryView, profile: ClerkProfileView, settings: ClerkSettingsView, notifications: ClerkNotificationsView, requests: ClerkRecordTransactionView };
const labels = { issues: 'Issue Documents', transactions: 'Transactions', documents: 'Documents & Files', reports: 'Reports', adjustments: 'Stock Edit Approvals', returns: 'Material Returns', history: 'Request History', users: 'Users Directory', profile: 'Profile', settings: 'Settings', notifications: 'Notifications', requests: 'Record Requests' };

export default function ClerkRecordRequestsShell({ displayName, onNavigate, onLogout, mode = 'requests' }) {
  const activeLabel = labels[mode] || labels.requests;
  const View = views[mode] || views.requests;
  const { unreadCount } = useNotifications({ limit: 1 });
  const [chatOpen, setChatOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigateFromSidebar = (label) => {
    setSidebarOpen(false);
    onNavigate(label);
  };

  return <div className="clerk-workspace flex min-h-screen bg-[#f8fbff] text-slate-800">
    {sidebarOpen && <button type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" />}
    <aside className={`${sidebarOpen ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-40 w-48 shrink-0 flex-col bg-[#062b58] text-white lg:static lg:flex`}>
      <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4"><div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1"><img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" /></div><div><p className="text-[11px] font-bold">BDU Smart Store</p><p className="text-[10px] text-blue-100">Management System</p></div></div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5" aria-label="Clerk navigation">{navItems.map(([label, Icon]) => <button key={label} type="button" onClick={() => navigateFromSidebar(label)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === activeLabel ? 'bg-[#1976df] text-white shadow-sm' : 'text-blue-50 hover:bg-white/10'}`}><Icon className="h-4 w-4 shrink-0" />{label}{label === 'Transactions' && <span className="ml-auto rounded-full bg-blue-500 px-2 py-0.5 text-[10px]">35</span>}{label === 'Notifications' && unreadCount > 0 && <span className="ml-auto rounded-full bg-blue-500 px-2 py-0.5 text-[10px]">{unreadCount}</span>}</button>)}</nav>
      <button type="button" onClick={onLogout} className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold text-white hover:text-blue-200"><LogOut className="h-4 w-4" />Logout</button>
    </aside>
    <main className="min-w-0 flex-1">
      <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div className="flex min-w-0 items-center gap-3"><button type="button" aria-label="Open Clerk navigation" title="Open navigation" onClick={() => setSidebarOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu className="h-5 w-5" /></button><div className="min-w-0"><h1 className="truncate text-xl font-extrabold text-[#102b50]">{activeLabel}</h1><p className="truncate text-[11px] text-slate-500">Welcome back, {displayName}!</p></div></div><div className="flex shrink-0 items-center gap-2 text-[10px]"><div className="hidden items-center gap-2 text-slate-600 sm:flex"><CalendarDays className="h-4 w-4" /><b>May 11, 2025</b></div><button type="button" onClick={() => setChatOpen((value) => !value)} aria-expanded={chatOpen} aria-label="Open Clerk Smart Chat" title="Open Clerk Smart Chat" className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[10px] font-bold ${chatOpen ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}><MessageCircle className="h-4 w-4" /><span className="hidden sm:inline">Smart Chat</span></button><button type="button" onClick={() => onNavigate('Notifications')} aria-label="Open notifications" title="Open notifications" className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"><Bell className="h-4 w-4" />{unreadCount > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">{unreadCount}</span>}</button><span className="hidden text-slate-400 sm:inline">Clerk</span><ClerkProfileAvatar displayName={displayName} /></div></header>
      <div className={`${['requests', 'returns', 'adjustments'].includes(mode) ? 'clerk-record-workspace-content w-full max-w-none' : 'mx-auto max-w-[1220px]'} space-y-3 px-4 pt-4 lg:px-6`}>{chatOpen && <ClerkOperationsAssistant panelOnly />}{mode === 'returns' ? <MaterialReturnsPage embedded /> : mode === 'adjustments' ? <InventoryAdjustmentWorkflow embedded /> : <View onNavigate={onNavigate} />}</div>
      <footer className="clerk-portal-footer">© 2025 BDU Smart Store Management System · Clerk Operations Portal</footer>
    </main>
  </div>;
}
