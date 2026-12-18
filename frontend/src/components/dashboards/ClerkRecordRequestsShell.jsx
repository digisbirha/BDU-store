import { useMemo, useState } from 'react';
import bduLogo from '../../assets/logo.png';
import ClerkRecordTransactionView from './ClerkRecordTransactionView';
import ClerkIssueDocumentsView from './ClerkIssueDocumentsView';
import ClerkTransactionsView from './ClerkTransactionsView';
import ClerkDocumentsFilesView from './ClerkDocumentsFilesView';
import ClerkReportsView from './ClerkReportsView';
import ClerkRequestHistoryView from './ClerkRequestHistoryView';
import ClerkUsersDirectoryView from './ClerkUsersDirectoryView';
import ClerkSettingsView from './ClerkSettingsView';
import ClerkNotificationsView from './ClerkNotificationsView';
import ClerkWorkspaceHeader from './ClerkWorkspaceHeader';
import ClerkProfileView from './ClerkProfileView';
import InventoryAdjustmentWorkflow from '../../pages/InventoryAdjustmentWorkflow';
import MaterialReturnsPage from '../../pages/MaterialReturnsPage';
import MaterialRequestTracking from '../requests/MaterialRequestTracking';
import clerkNavigationItems from './clerkNavigation';
const views = { issues: ClerkIssueDocumentsView, transactions: ClerkTransactionsView, documents: ClerkDocumentsFilesView, reports: ClerkReportsView, history: ClerkRequestHistoryView, tracking: MaterialRequestTracking, users: ClerkUsersDirectoryView, profile: ClerkProfileView, settings: ClerkSettingsView, notifications: ClerkNotificationsView, requests: ClerkRecordTransactionView };
const labels = { issues: 'Issue Documents', transactions: 'Transactions', documents: 'Documents & Files', reports: 'Reports', adjustments: 'Stock Edit Approvals', returns: 'Material Returns', history: 'Request History', tracking: 'Request Tracking', users: 'Users Directory', profile: 'Profile', settings: 'Settings', notifications: 'Notifications', requests: 'Record Requests' };

export default function ClerkRecordRequestsShell({ displayName, onNavigate, onLogout, mode = 'requests', sidebarCollapsed, onToggleSidebar }) {
  const activeLabel = labels[mode] || labels.requests;
  const View = views[mode] || views.requests;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigateFromSidebar = (label) => {
    setSidebarOpen(false);
    onNavigate(label);
  };
  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];
    return clerkNavigationItems
      .filter(([label]) => label.toLowerCase().includes(query))
      .map(([label]) => ({ key: `page-${label}`, title: label, detail: 'Open Clerk workspace', destination: label }));
  }, [searchQuery]);

  return <div className="clerk-workspace flex min-h-screen bg-[#f8fbff] text-slate-800 lg:h-screen lg:overflow-hidden">
    {sidebarOpen && <button type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" />}
    <aside className={`${sidebarOpen ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-40 w-56 shrink-0 flex-col bg-gradient-to-b from-[#052653] via-[#073875] to-[#061d43] text-white shadow-xl shadow-blue-950/15 lg:sticky lg:top-0 lg:flex lg:h-screen lg:self-start ${sidebarCollapsed ? 'lg:w-20' : 'lg:w-56'}`}>
      <div className={`flex items-center gap-3 border-b border-white/15 px-3 py-4 ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''}`}><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white p-1"><img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" /></div><div className={sidebarCollapsed ? 'lg:hidden' : ''}><p className="text-[11px] font-bold">BDU Smart Store</p><p className="text-[10px] text-blue-100">Management System</p></div></div>
      <nav className={`flex-1 space-y-1 overflow-y-auto px-2 py-5 ${sidebarCollapsed ? 'lg:px-1.5' : ''}`} aria-label="Clerk navigation">{clerkNavigationItems.map(([label, Icon]) => <button key={label} type="button" onClick={() => navigateFromSidebar(label)} aria-label={label} title={sidebarCollapsed ? label : undefined} aria-current={label === activeLabel ? 'page' : undefined} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[10px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''} ${label === activeLabel ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-blue-950/25' : 'text-blue-50 hover:translate-x-0.5 hover:bg-white/10'}`}><Icon className="h-4 w-4 shrink-0" /><span className={sidebarCollapsed ? 'lg:hidden' : ''}>{label}</span></button>)}</nav>
      <div className={`border-t border-white/10 px-4 py-4 text-[9px] font-semibold text-blue-100 ${sidebarCollapsed ? 'lg:hidden' : ''}`}><p>BDU SMART STORE</p><p className="mt-1 text-blue-300">Clerk operations workspace</p></div>
    </aside>
    <main className="min-w-0 flex-1 lg:h-screen lg:overscroll-contain lg:overflow-y-auto">
        <ClerkWorkspaceHeader
          displayName={displayName}
          activeLabel={activeLabel}
          onMenuClick={() => {
            if (window.matchMedia('(min-width: 1024px)').matches) {
              onToggleSidebar();
            } else {
              setSidebarOpen(true);
            }
          }}
          sidebarCollapsed={sidebarCollapsed}
          onNavigate={onNavigate}
          onLogout={onLogout}
          onRefresh={() => window.location.reload()}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchResults={searchResults}
          onSearchResult={navigateFromSidebar}
        />
      <div className="clerk-record-workspace-content min-w-0 w-full flex-1">{mode === 'returns' ? <MaterialReturnsPage embedded /> : mode === 'adjustments' ? <InventoryAdjustmentWorkflow embedded /> : <View onNavigate={onNavigate} />}</div>
      <footer className="clerk-portal-footer">© 2025 BDU Smart Store Management System · Clerk Operations Portal</footer>
    </main>
  </div>;
}
