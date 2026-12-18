import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, ClipboardCheck, Clock3, FileText, PackageCheck, RefreshCw, Users, XCircle } from 'lucide-react';
import dashboardService from '../../services/dashboardService';
import bduLogo from '../../assets/logo.png';
import clerkCampus from '../../assets/image5.png';
import ClerkWorkspaceHeader from './ClerkWorkspaceHeader';
import clerkNavigationItems from './clerkNavigation';

const formatDate = (value) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : 'Loading...';

function StatCard({ label, value, Icon, tone, loading }) {
  return <article className={`group flex min-h-28 items-center justify-between gap-4 rounded-2xl border bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${tone}`}>
    <div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-2 text-3xl font-black tracking-tight text-slate-900">{value ?? (loading ? '...' : '—')}</p><p className="mt-1 text-[9px] font-semibold text-slate-400">Live store data</p></div>
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-100 transition group-hover:scale-105"><Icon className="h-5 w-5" /></span>
  </article>;
}

function ProgressRing({ label, value, total, color }) {
  const percentage = total ? Math.min(100, Math.round((Number(value || 0) / total) * 100)) : 0;
  const circumference = 2 * Math.PI * 29;
  return <div className="flex items-center gap-3"><div className="relative h-[76px] w-[76px] shrink-0"><svg viewBox="0 0 76 76" className="h-full w-full -rotate-90"><circle cx="38" cy="38" r="29" fill="none" stroke="#e2e8f0" strokeWidth="7" /><circle cx="38" cy="38" r="29" fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference - (circumference * percentage) / 100} /></svg><b className="absolute inset-0 flex items-center justify-center text-sm text-slate-800">{percentage}%</b></div><div><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 text-xl font-extrabold text-slate-900">{value ?? 0}</p><p className="text-[10px] text-slate-500">of {total} requests</p></div></div>;
}

function StageBars({ stages, total }) {
  return <div className="space-y-3">{stages.map(([label, value, color]) => { const percentage = total ? Math.max(5, Math.round((Number(value || 0) / total) * 100)) : 5; return <div key={label}><div className="mb-1 flex items-center justify-between gap-3 text-[10px]"><span className="font-semibold text-slate-600">{label}</span><b className="text-slate-900">{value ?? 0}</b></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, percentage)}%` }} /></div></div>; })}</div>;
}

export default function ClerkDashboardHome({ displayName, onNavigate, onLogout, sidebarCollapsed, onToggleSidebar }) {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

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
    ['Total Requests', totals.totalRequests, FileText, 'border-blue-200'],
    ['Pending Verification', totals.pendingVerification, ClipboardCheck, 'border-amber-200'],
    ['Awaiting Head Approval', totals.awaitingHeadApproval, Clock3, 'border-indigo-200'],
    ['Approved', totals.approved, CheckCircle2, 'border-emerald-200'],
    ['Rejected', totals.rejected, XCircle, 'border-rose-200'],
    ['Completed', totals.completed, CheckCircle2, 'border-teal-200'],
    ['Work Queue', totals.queue, Users, 'border-cyan-200'],
    ['Low Stock Items', totals.lowStock, PackageCheck, 'border-orange-200'],
  ];
  const totalRequests = Number(totals.totalRequests) || 0;
  const workflowStages = [
    ['Pending verification', totals.pendingVerification, 'bg-amber-400'],
    ['Awaiting approval', totals.awaitingHeadApproval, 'bg-indigo-500'],
    ['Approved', totals.approved, 'bg-emerald-500'],
    ['Completed', totals.completed, 'bg-teal-500'],
  ];
  const transactionBars = (dashboard?.recentTransactions || []).slice(0, 7).reverse();
  const maxTransactionQuantity = Math.max(0, ...transactionBars.map((transaction) => Number(transaction.quantity) || 0));
  const destinationForBrief = (message) => {
    if (/low.stock/i.test(message)) return 'Reports';
    if (/request|verification|printing/i.test(message)) return 'Record Requests';
    return '';
  };
  const quickResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];
    const requestResults = (dashboard?.recentRequests || [])
      .filter((request) => [request.requestCode, request.requestNumber, request.requester?.name, request.department, request.status].filter(Boolean).join(' ').toLowerCase().includes(query))
      .map((request) => ({
        key: `request-${request._id}`,
        title: request.requestCode || request.requestNumber || 'Material request',
        detail: `${request.requester?.name || 'Requester'} · ${request.status || 'Request'}`,
        destination: 'Request Tracking',
      }));
    const transactionResults = (dashboard?.recentTransactions || [])
      .filter((transaction) => [transaction.transactionNumber, transaction.item?.name, transaction.item?.code, transaction.issuedTo?.name].filter(Boolean).join(' ').toLowerCase().includes(query))
      .map((transaction) => ({
        key: `transaction-${transaction._id}`,
        title: transaction.transactionNumber || transaction.item?.name || 'Issued transaction',
        detail: `${transaction.item?.name || 'Item'} · ${transaction.quantity || 0} issued`,
        destination: 'Transactions',
      }));
    const pageResults = clerkNavigationItems
      .filter(([label]) => label.toLowerCase().includes(query))
      .map(([label]) => ({ key: `page-${label}`, title: label, detail: 'Open Clerk workspace', destination: label }));
    return [...requestResults, ...transactionResults, ...pageResults].slice(0, 6);
  }, [dashboard, searchQuery]);
  const openSearchResult = (destination) => {
    setSearchQuery('');
    onNavigate(destination);
  };

  return <div className="clerk-dashboard-shell flex min-h-screen bg-gradient-to-br from-[#eef5ff] via-[#f7faff] to-[#e9f2ff] text-slate-800 lg:h-screen lg:overflow-hidden">
    {sidebarOpen && <button type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" />}
    <aside className={`${sidebarOpen ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-40 w-56 shrink-0 flex-col bg-gradient-to-b from-[#052653] via-[#073875] to-[#061d43] text-white shadow-xl shadow-blue-950/15 lg:sticky lg:top-0 lg:flex lg:h-screen lg:self-start ${sidebarCollapsed ? 'lg:w-20' : 'lg:w-56'}`}>
      <div className={`flex items-center gap-3 border-b border-white/15 px-3 py-4 ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''}`}><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white p-1"><img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" /></div><div className={sidebarCollapsed ? 'lg:hidden' : ''}><p className="text-[11px] font-bold">BDU Smart Store</p><p className="text-[10px] text-blue-100">Management System</p></div></div>
      <nav aria-label="Clerk navigation" className={`flex-1 space-y-1 overflow-y-auto px-2 py-5 ${sidebarCollapsed ? 'lg:px-1.5' : ''}`}>{clerkNavigationItems.map(([label, Icon]) => <button key={label} type="button" onClick={() => { setSidebarOpen(false); onNavigate(label); }} aria-label={label} title={sidebarCollapsed ? label : undefined} aria-current={label === 'Dashboard' ? 'page' : undefined} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[10px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''} ${label === 'Dashboard' ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-blue-950/25' : 'text-blue-50 hover:translate-x-0.5 hover:bg-white/10'}`}><Icon className="h-4 w-4 shrink-0" /><span className={sidebarCollapsed ? 'lg:hidden' : ''}>{label}</span></button>)}</nav>
      <div className={`border-t border-white/10 px-4 py-4 text-[9px] font-semibold text-blue-100 ${sidebarCollapsed ? 'lg:hidden' : ''}`}><p>BDU SMART STORE</p><p className="mt-1 text-blue-300">Clerk operations workspace</p></div>
    </aside>
    <main className="min-w-0 flex-1 lg:h-screen lg:overscroll-contain lg:overflow-y-auto">
      <ClerkWorkspaceHeader
        displayName={displayName}
        activeLabel="Dashboard"
        onNavigate={onNavigate}
        onLogout={onLogout}
        onRefresh={() => void loadDashboard()}
        refreshing={refreshing}
        onMenuClick={() => {
          if (window.matchMedia('(min-width: 1024px)').matches) {
            onToggleSidebar();
          } else {
            setSidebarOpen(true);
          }
        }}
        sidebarCollapsed={sidebarCollapsed}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchResults={quickResults}
        onSearchResult={openSearchResult}
        searchLoading={!dashboard}
      />
      <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-5 lg:p-7">
        <section className="relative isolate overflow-hidden rounded-3xl border border-white/70 bg-[#062b58] shadow-xl shadow-blue-900/10">
          <img src={clerkCampus} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_55%]" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#052653]/95 via-[#073875]/80 to-[#073875]/20" />
          <div className="relative flex min-h-40 flex-wrap items-center justify-between gap-5 px-5 py-6 text-white sm:px-8 lg:min-h-44 lg:px-10">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[9px] font-extrabold uppercase tracking-[0.16em] text-cyan-100 backdrop-blur">
                <span className={`h-2 w-2 rounded-full ${dashboard ? 'animate-pulse bg-emerald-300' : error ? 'bg-rose-300' : 'animate-pulse bg-amber-300'}`} />
                {dashboard ? 'Live clerk operations' : error ? 'Dashboard data unavailable' : 'Connecting to live data'}
              </div>
              <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">Welcome back, {displayName}.</h2>
              <p className="mt-1 max-w-xl text-xs leading-5 text-blue-50 sm:text-sm">Your store activity, approvals, and inventory priorities in one place.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => onNavigate('Record Requests')} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[10px] font-extrabold text-blue-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-cyan-50"><FileText className="h-4 w-4" />Open request queue<ArrowUpRight className="h-3.5 w-3.5" /></button>
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-[10px] font-bold text-white backdrop-blur"><Clock3 className="h-4 w-4 text-cyan-200" />{dashboard?.generatedAt ? `Updated ${new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(dashboard.generatedAt))}` : 'Loading live data'}</span>
              </div>
            </div>
            <div className="hidden max-w-[190px] text-right lg:block">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-white/90">BDU Smart Store</p>
              <p className="mt-2 font-serif text-2xl font-bold italic leading-tight text-cyan-100">Smart Store<br />Smart Service</p>
            </div>
          </div>
        </section>
        {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
        <section className="rounded-3xl border border-white bg-white/90 p-4 shadow-lg shadow-blue-900/5 backdrop-blur sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/20"><ClipboardCheck className="h-5 w-5" /></span><div><p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-blue-700">Work overview</p><h2 className="mt-0.5 text-lg font-black text-slate-900">Today at a glance</h2><p className="mt-0.5 text-[11px] text-slate-500">Monitor request handling, approvals, transactions, and notifications.</p></div></div>
            <button type="button" onClick={() => void loadDashboard()} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-blue-100 bg-white px-3 py-2 text-[10px] font-bold text-blue-800 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />Refresh live data</button>
          </div>
          <div className="mt-5 grid gap-4 xl:grid-cols-[1.1fr_1fr_1.1fr]">
            <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-4 shadow-sm"><div className="flex items-center justify-between"><div><p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-blue-700">Workflow health</p><h3 className="mt-1 text-sm font-extrabold text-slate-900">Request completion</h3></div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-extrabold text-emerald-700"><i className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />Live</span></div><div className="mt-4 grid gap-4 sm:grid-cols-2"><ProgressRing label="Approved" value={totals.approved} total={totalRequests} color="#10b981" /><ProgressRing label="Completed" value={totals.completed} total={totalRequests} color="#0d9488" /></div></div>
            <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50/70 to-white p-4 shadow-sm"><p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-violet-700">Request pipeline</p><h3 className="mt-1 text-sm font-extrabold text-slate-900">Where work is waiting</h3><div className="mt-5"><StageBars stages={workflowStages} total={totalRequests} /></div></div>
            <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/60 to-white p-4 shadow-sm"><div className="flex items-center justify-between"><div><p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">Issue activity</p><h3 className="mt-1 text-sm font-extrabold text-slate-900">Recent quantities issued</h3></div><span className="text-[9px] font-semibold text-slate-400">Last {transactionBars.length || 0}</span></div><div className="mt-5 flex h-32 items-stretch gap-2">{transactionBars.length ? transactionBars.map((transaction, index) => { const quantity = Number(transaction.quantity) || 0; const height = maxTransactionQuantity ? Math.max(8, Math.round((quantity / maxTransactionQuantity) * 100)) : 0; return <div key={transaction._id || index} aria-label={`${quantity} units issued on ${formatDate(transaction.transactionDate)}`} className="group flex h-full min-w-0 flex-1 flex-col items-center"><span className="h-4 text-[9px] font-bold text-emerald-700 opacity-0 transition-opacity group-hover:opacity-100">{quantity}</span><div className="flex h-24 w-full items-end"><div className="min-h-[3px] w-full rounded-t-md bg-gradient-to-t from-teal-600 to-cyan-400 shadow-sm transition-all group-hover:from-teal-700 group-hover:to-cyan-500" style={{ height: `${height}%` }} title={`${quantity} issued`} /></div><span className="h-4 w-full truncate text-center text-[8px] text-slate-400">{formatDate(transaction.transactionDate).split(' ')[0]}</span></div>; }) : <p className="m-auto text-[10px] text-slate-500">No issue activity recorded yet.</p>}</div></div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value, Icon, tone]) => <StatCard key={label} label={label} value={value} Icon={Icon} tone={tone} loading={!dashboard} />)}</div>
        </section>
              <section className="grid gap-4 xl:grid-cols-[1fr_1.35fr]">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><AlertTriangle className="h-4 w-4" /></span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Smart brief</p>
                      <h2 className="text-sm font-extrabold text-slate-900">Operational priorities</h2>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    {(dashboard?.smartBrief || ['Loading live operational priorities...']).map((message, index) => {
                      const destination = destinationForBrief(message);
                      const BriefItem = destination ? 'button' : 'div';
                      return (
                        <BriefItem key={`${message}-${index}`} type={destination ? 'button' : undefined} onClick={destination ? () => onNavigate(destination) : undefined} className={`flex w-full items-start gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 text-left text-[11px] font-semibold text-slate-700 ${destination ? 'hover:border-blue-200 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500' : ''}`}>
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                          {message}
                          {destination && <span className="ml-auto shrink-0 text-[9px] font-bold text-blue-700">View {destination}</span>}
                        </BriefItem>
                      );
                    })}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">7-day trend</p>
                      <h2 className="text-sm font-extrabold text-slate-900">Requests and issued quantities</h2>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400">Live database</span>
                  </div>
                  <div className="mt-5 flex h-36 items-end gap-2">
                    {(dashboard?.trend || []).map((entry) => {
                      const max = Math.max(1, ...((dashboard?.trend || []).map((item) => Math.max(item.requests, item.issuedQuantity))));
                      const requestHeight = Math.max(entry.requests ? 12 : 4, Math.round((entry.requests / max) * 100));
                      const issuedHeight = Math.max(entry.issuedQuantity ? 12 : 4, Math.round((entry.issuedQuantity / max) * 100));
                      return (
                        <div key={entry.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={`${entry.label}: ${entry.requests} requests, ${entry.issuedQuantity} issued`}>
                          <div className="flex h-[calc(100%-18px)] w-full items-end justify-center gap-1">
                            <div className="w-1/3 rounded-t bg-blue-400" style={{ height: `${requestHeight}%` }} />
                            <div className="w-1/3 rounded-t bg-teal-500" style={{ height: `${issuedHeight}%` }} />
                          </div>
                          <span className="mt-1 h-4 text-[8px] text-slate-400">{entry.label}</span>
                        </div>
                      );
                    })}
                    {!dashboard?.trend?.length && <p className="m-auto text-[11px] text-slate-500">Loading trend data...</p>}
                  </div>
                  <div className="mt-2 flex justify-center gap-4 text-[9px] font-bold text-slate-500"><span><i className="mr-1 inline-block h-2 w-2 rounded bg-blue-400" />Requests</span><span><i className="mr-1 inline-block h-2 w-2 rounded bg-teal-500" />Issued quantity</span></div>
                </div>
              </section>
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Activity register</p><h2 className="mt-1 text-lg font-extrabold text-slate-900">Recent issued transactions</h2></div><span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-600">{dashboard?.recentTransactions?.length || 0} records</span></div><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-xs"><thead className="bg-slate-50 text-slate-600"><tr>{['Item', 'Issued to', 'Quantity', 'Date'].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{(dashboard?.recentTransactions || []).map((transaction) => <tr key={transaction._id} className="border-t border-slate-100"><td className="px-3 py-3 font-semibold">{transaction.item?.name || 'Unknown item'}</td><td className="px-3 py-3">{transaction.issuedTo?.name || 'Requester'}</td><td className="px-3 py-3">{transaction.quantity || 0}</td><td className="px-3 py-3 text-slate-500">{formatDate(transaction.transactionDate)}</td></tr>)}{!dashboard?.recentTransactions?.length && <tr><td colSpan="4" className="px-3 py-8 text-center text-slate-500">No recent transactions.</td></tr>}</tbody></table></div></section>
      </div>
    </main>
  </div>;
}
