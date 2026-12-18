import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileText,
  Menu,
  Package,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import useNotifications from '../../hooks/useNotifications';
import { getMyRequests } from '../../services/requestService';
import { REQUEST_STATUS } from '../../utils/constants';
import SmartCopilotPanel from '../SmartCopilotPanel';
import RequesterAssetsPanel from '../requester/RequesterAssetsPanel';
import requesterCampus from '../../assets/image2.png';
import MaterialReturnsPage from '../../pages/MaterialReturnsPage';
import AssetReturnsPage from '../../pages/AssetReturnsPage';
import MaterialLossReportsPage from '../../pages/MaterialLossReportsPage';
import MaterialRequestTracking from '../requests/MaterialRequestTracking';
import RequesterSidebar from '../layout/RequesterSidebar';
import RequesterHeaderActions from '../layout/RequesterHeaderActions';

const navRoutes = {
  Dashboard: '/dashboard',
  'New Request': '/requests/create',
  'My Requests': '/requests/my-requests',
  'My Approvals': '/requests/my-approvals',
  'Items Catalog': '/items/catalog',
  Profile: '/profile',
  Notifications: '/notifications',
};

const STATUS_STYLES = {
  draft: 'bg-slate-100 text-slate-600 ring-slate-200',
  pending_clerk_verification: 'bg-amber-50 text-amber-700 ring-amber-200',
  pending_head_approval: 'bg-amber-50 text-amber-700 ring-amber-200',
  pending_authorization: 'bg-teal-50 text-teal-700 ring-teal-200',
  submitted: 'bg-amber-50 text-amber-700 ring-amber-200',
  returned_for_correction: 'bg-orange-50 text-orange-700 ring-orange-200',
  approved_head: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  authorized: 'bg-teal-50 text-teal-700 ring-teal-200',
  assigned: 'bg-sky-50 text-sky-700 ring-sky-200',
  ready: 'bg-sky-50 text-sky-700 ring-sky-200',
  partially_issued: 'bg-blue-50 text-blue-700 ring-blue-200',
  issued: 'bg-blue-50 text-blue-700 ring-blue-200',
  completed: 'bg-blue-50 text-blue-700 ring-blue-200',
  transaction_recorded: 'bg-blue-50 text-blue-700 ring-blue-200',
  rejected_head: 'bg-rose-50 text-rose-700 ring-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const STATUS_LABELS = {
  draft: 'Draft',
  pending_clerk_verification: 'Under verification',
  pending_head_approval: 'Pending Head Approval',
  pending_authorization: 'Pending Property Authorization',
  submitted: 'Pending Head Approval',
  returned_for_correction: 'Needs correction',
  approved_head: 'Head approved',
  authorized: 'Authorized',
  assigned: 'Assigned',
  ready: 'Ready for issue',
  partially_issued: 'Partially issued',
  issued: 'Issued',
  completed: 'Completed',
  transaction_recorded: 'Transaction recorded',
  rejected_head: 'Rejected',
  cancelled: 'Cancelled',
};

function formatDate(value) {
  if (!value) return 'Date unavailable';
  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

function MetricCard({ title, count, subtitle, icon: Icon, tone, surface, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${title}: ${count}. Open related requests.`}
      className={`group w-full rounded-2xl border bg-gradient-to-br p-4 text-left shadow-md shadow-blue-900/5 transition hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${surface}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`text-xs font-bold ${tone}`}>{title}</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{count}</p>
          <p className="mt-2 text-[11px] text-slate-500">{subtitle}</p>
        </div>
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-sm ${tone
            .replace('text-', 'bg-')
            .replace('700', '100')
            .replace('600', '100')}`}
        >
          <Icon className={`h-5 w-5 ${tone}`} />
        </div>
      </div>
      <ArrowRight className="mt-3 h-4 w-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-blue-700" aria-hidden="true" />
    </button>
  );
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${
        STATUS_STYLES[status] || 'bg-slate-50 text-slate-600 ring-slate-200'
      }`}
    >
      {STATUS_LABELS[status] || status || 'Unknown'}
    </span>
  );
}

function EmptyState({ onCreate }) {
  return (
    <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/50 p-8 text-center">
      <FileText className="mx-auto h-8 w-8 text-emerald-600" />
      <h3 className="mt-3 text-sm font-extrabold text-slate-900">Your request workspace is clear</h3>
      <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-600">
        Create your first material request and track every approval and issue from here.
      </p>
      <button
        type="button"
        onClick={onCreate}
        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
      >
        <Plus className="h-4 w-4" />
        Create request
      </button>
    </div>
  );
}

export default function RequesterDashboard() {
  const { user } = useAuth();
  const { notifications, unreadCount, refresh: refreshNotifications } = useNotifications();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const section = searchParams.get('section');
  const activeNav = section === 'material-returns' ? 'Material Returns' : section === 'fixed-asset-returns' ? 'Fixed Asset Returns' : section === 'loss-reports' ? 'Loss Reports' : section === 'request-tracking' ? 'Request Tracking' : 'Dashboard';
  const setActiveNav = (label) => {
    if (label === 'Material Returns' || label === 'Fixed Asset Returns' || label === 'Loss Reports' || label === 'Request Tracking') {
      const sectionByLabel = {
        'Material Returns': 'material-returns',
        'Fixed Asset Returns': 'fixed-asset-returns',
        'Loss Reports': 'loss-reports',
        'Request Tracking': 'request-tracking',
      };
      setSearchParams({ section: sectionByLabel[label] });
      return;
    }
    if (searchParams.has('section')) setSearchParams({}, { replace: true });
  };
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [assetRefreshToken, setAssetRefreshToken] = useState(0);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);

  const displayName = user?.name || 'User';
  const firstName = displayName.trim().split(/\s+/)[0] || 'there';
  const currentHour = new Date().getHours();
  const greeting = currentHour < 12 ? 'Good morning' : currentHour < 18 ? 'Good afternoon' : 'Good evening';
  const isDesktopNavigation = window.innerWidth >= 768;

  const loadRequests = useCallback(async (refreshAll = false) => {
    setRefreshing(true);
    setError('');
    if (refreshAll) setAssetRefreshToken((current) => current + 1);

    try {
      const results = await Promise.allSettled([
        getMyRequests(),
        ...(refreshAll ? [refreshNotifications()] : []),
      ]);
      if (results[0].status === 'rejected') throw results[0].reason;
      setRequests(Array.isArray(results[0].value.data?.data) ? results[0].value.data.data : []);
      setLastUpdated(new Date());
      if (refreshAll && results[1].status === 'rejected') {
        setError('Your requests refreshed, but notifications could not be refreshed.');
        return false;
      }
      return true;
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'We could not load your request activity.');
      return false;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    const refreshTimer = window.setTimeout(loadRequests, 0);
    const refreshInterval = window.setInterval(loadRequests, 60000);

    return () => {
      window.clearTimeout(refreshTimer);
      window.clearInterval(refreshInterval);
    };
  }, [loadRequests]);

  useEffect(() => {
    if (hash !== '#request-activity') return;
    document.getElementById('request-activity')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  const stats = useMemo(
    () =>
      requests.reduce(
        (result, request) => {
          const status = request.status || 'Pending';
          result.total += 1;

          if (
            [
              REQUEST_STATUS.PENDING_CLERK_VERIFICATION,
              REQUEST_STATUS.PENDING_HEAD_APPROVAL,
              REQUEST_STATUS.PENDING_PROPERTY_AUTHORIZATION,
              REQUEST_STATUS.RETURNED_FOR_CORRECTION,
              'Pending Head Approval',
              'Pending Property Admin Authorization',
              'pending_authorization',
              'Pending Clerk Printing',
              'Pending Storekeeper Processing',
            ].includes(status)
          ) {
            result.pending += 1;
          }

          if (status === REQUEST_STATUS.RETURNED_FOR_CORRECTION) {
            result.corrections += 1;
          }

          if (
            [
              REQUEST_STATUS.HEAD_APPROVED,
              REQUEST_STATUS.AUTHORIZED,
              REQUEST_STATUS.ASSIGNED,
              REQUEST_STATUS.READY,
              REQUEST_STATUS.PARTIALLY_ISSUED,
              'Partially Issued',
            ].includes(status)
          ) {
            result.approved += 1;
          }

          if ([REQUEST_STATUS.HEAD_REJECTED, 'Rejected by Head', 'Rejected by Property Admin'].includes(status)) {
            result.rejected += 1;
          }

          if ([REQUEST_STATUS.ISSUED, REQUEST_STATUS.TRANSACTION_RECORDED, REQUEST_STATUS.COMPLETED, 'Fully Issued', 'Completed'].includes(status)) {
            result.issued += 1;
          }

          return result;
        },
        { total: 0, pending: 0, corrections: 0, approved: 0, rejected: 0, issued: 0 },
      ),
    [requests],
  );

  const recentRequests = requests.slice(0, 5);
  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];

    return requests.flatMap((request) => {
      const requestFields = [
        request.requestId,
        request.requestCode,
        request.requestTitle,
        request.purpose,
        request.department,
        request.status,
        ...(request.items || []).flatMap((line) => [line.item?.name, line.item?.code]),
      ].filter(Boolean);
      const requestMatches = requestFields.join(' ').toLowerCase().includes(query);
      const document = request.printDocument;
      const documentFields = [document?.documentNumber, document?.originalName, document?.fileName].filter(Boolean);
      const documentMatches = documentFields.join(' ').toLowerCase().includes(query);
      const results = [];

      if (requestMatches) {
        results.push({
          key: `request-${request._id}`,
          title: request.requestId || request.requestCode || 'Material request',
          detail: `${request.requestTitle || request.purpose || 'Request'} · ${STATUS_LABELS[request.status] || request.status || 'Status unavailable'}`,
          searchValue: query,
          type: 'Request',
        });
      }
      if (documentMatches) {
        results.push({
          key: `document-${document._id}`,
          title: document.originalName || document.documentNumber || document.fileName,
          detail: `Document for ${request.requestId || request.requestCode || 'material request'}`,
          searchValue: query,
          type: 'Document',
        });
      }
      return results;
    }).slice(0, 7);
  }, [requests, searchQuery]);

  const openSearchResult = (result) => {
    setSearchOpen(false);
    setSearchQuery('');
    navigate(`/requests/my-requests?search=${encodeURIComponent(result.searchValue)}`, { viewTransition: true });
  };

  useEffect(() => {
    const closeSearch = (event) => {
      if (event.key === 'Escape') setSearchOpen(false);
      if (event.type === 'pointerdown' && !searchRef.current?.contains(event.target)) setSearchOpen(false);
    };
    document.addEventListener('keydown', closeSearch);
    document.addEventListener('pointerdown', closeSearch);
    return () => {
      document.removeEventListener('keydown', closeSearch);
      document.removeEventListener('pointerdown', closeSearch);
    };
  }, []);

  const workflowPendingCount = Math.max(0, stats.pending - stats.corrections);
  const copilotRecommendation = stats.corrections > 0
    ? { label: 'Update requests needing correction', path: '/requests/my-approvals?filter=Needs%20attention' }
    : stats.rejected > 0
    ? { label: 'Review items needing attention', path: '/requests/my-approvals?filter=Needs%20attention' }
    : workflowPendingCount > 0
      ? { label: 'Track requests in review', path: '/requests/my-approvals?filter=Pending' }
      : { label: 'Create a material request', path: '/requests/create' };
  const openNewRequest = () => {
    setActiveNav('New Request');
    setMobileNavOpen(false);
    navigate('/requests/create', { viewTransition: true });
  };

  const selectNav = (label) => {
    setActiveNav(label);
    setMobileNavOpen(false);
    setNotificationsOpen(false);

    if (label === 'Dashboard') {
      setActiveNav('Dashboard');
      void loadRequests(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (label === 'New Request') {
      setActiveNav('Dashboard');
      openNewRequest();
      return;
    }

    if (label === 'Request History') {
      navigate('/requests/my-requests', { viewTransition: true });
      return;
    }

    if (navRoutes[label]) {
      navigate(navRoutes[label], { viewTransition: true });
    }
  };

  return (
    <div className="ux-shell flex h-screen min-h-0 overflow-hidden text-slate-800">
      <RequesterSidebar activeLabel={activeNav} onNavigate={selectNav} pendingCount={stats.pending} collapsed={sidebarCollapsed} />

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 md:hidden"
          role="presentation"
          onClick={() => setMobileNavOpen(false)}
        >
          <div onClick={(event) => event.stopPropagation()}>
            <RequesterSidebar
              activeLabel={activeNav}
              onNavigate={selectNav}
              pendingCount={stats.pending}
              mobile
              onClose={() => setMobileNavOpen(false)}
            />
          </div>
        </div>
      )}

      <motion.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="min-w-0 min-h-0 flex flex-1 flex-col overflow-hidden"
      >
        <header className="ux-topbar relative z-50 flex min-h-[72px] items-center justify-between px-4 sm:px-5 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (window.matchMedia('(min-width: 768px)').matches) {
                  setSidebarCollapsed((value) => !value);
                } else {
                  setMobileNavOpen((value) => !value);
                }
              }}
              className="shrink-0 rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-emerald-700"
              aria-label={isDesktopNavigation
                ? sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'
                : mobileNavOpen ? 'Close navigation' : 'Open navigation'}
              aria-expanded={isDesktopNavigation ? !sidebarCollapsed : mobileNavOpen}
              title={isDesktopNavigation
                ? sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'
                : mobileNavOpen ? 'Close navigation' : 'Open navigation'}
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <div className="ux-breadcrumb">
                <span>Dashboard</span>
                <span>›</span>
                <span className="current">{activeNav === 'Dashboard' ? 'Overview' : activeNav}</span>
              </div>

              <h1 className="mt-2 text-xl font-extrabold text-[#0b2f68]">
                {activeNav === 'Dashboard' ? 'Dashboard overview' : activeNav}
              </h1>
              <p className="text-[11px] text-slate-500">Welcome back, {displayName}.</p>
            </div>
          </div>

          <div ref={searchRef} className="relative hidden min-w-0 flex-1 md:block">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-800" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => { setSearchQuery(event.target.value); setSearchOpen(true); }}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && searchResults[0]) openSearchResult(searchResults[0]);
                }}
                placeholder="Search requests, documents..."
                aria-label="Search your requests and related documents"
                aria-expanded={searchOpen && Boolean(searchQuery.trim())}
                aria-controls="requester-dashboard-search-results"
                className="h-11 w-full rounded-full border border-blue-100 bg-gradient-to-r from-white to-blue-50/70 pl-11 pr-11 text-xs text-slate-700 shadow-inner outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100"
              />
              {searchQuery && <button type="button" onClick={() => { setSearchQuery(''); setSearchOpen(false); }} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-white hover:text-slate-700"><X className="h-4 w-4" /></button>}
            </div>
            {searchOpen && searchQuery.trim() && <div id="requester-dashboard-search-results" role="listbox" className="absolute left-0 right-0 top-[calc(100%+10px)] z-[60] overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/15">
              {searchResults.length ? searchResults.map((result) => <button key={result.key} type="button" role="option" aria-selected="false" onClick={() => openSearchResult(result)} className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                <span className="min-w-0"><span className="mb-0.5 inline-flex rounded-full bg-blue-50 px-2 py-0.5 text-[9px] font-bold text-blue-800">{result.type}</span><b className="block truncate text-xs text-slate-800">{result.title}</b><small className="mt-0.5 block truncate text-[10px] text-slate-500">{result.detail}</small></span><ArrowRight className="h-4 w-4 shrink-0 text-blue-700" />
              </button>) : <p className="px-3 py-4 text-center text-xs text-slate-500">{loading ? 'Loading your requests...' : 'No matching requests or documents found.'}</p>}
            </div>}
          </div>

          <RequesterHeaderActions
            unreadCount={unreadCount}
            onRefresh={() => loadRequests(true)}
            onNotificationsClick={() => setNotificationsOpen((value) => !value)}
            isRefreshing={refreshing}
            notificationPanel={notificationsOpen && (
              <div className="ux-notification absolute right-0 top-11 z-20 w-64 p-3 text-xs">
                <div className="flex items-center justify-between"><b>Notifications</b><span className="text-[10px] text-slate-500">{unreadCount} unread</span></div>
                <div className="mt-2 space-y-2">{notifications.slice(0, 3).map((notification) => <div key={notification._id} className={`rounded-lg p-2 ${notification.read ? 'bg-slate-50' : 'bg-emerald-50'}`}><p className="font-bold text-slate-700">{notification.title}</p><p className="mt-0.5 line-clamp-2 text-[10px] text-slate-600">{notification.message}</p></div>)}{!notifications.length && <p className="rounded-lg bg-slate-50 p-2 text-slate-600">No notifications yet.</p>}</div>
                <button
                  type="button"
                  onClick={() => selectNav('Notifications')}
                  className="mt-2 font-bold text-emerald-700"
                >
                  Open notification center <ArrowRight className="inline h-3 w-3" />
                </button>
              </div>
            )}
          />
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {activeNav === 'Request Tracking' ? <MaterialRequestTracking /> : activeNav === 'Material Returns' ? <MaterialReturnsPage embedded /> : activeNav === 'Fixed Asset Returns' ? <AssetReturnsPage embedded /> : activeNav === 'Loss Reports' ? <MaterialLossReportsPage embedded /> : <div className="mx-auto max-w-[1240px] space-y-5 p-5 lg:p-8">
          <section className="relative isolate overflow-hidden rounded-3xl border border-white/70 bg-[#062b58] shadow-xl shadow-blue-900/15">
            <img src={requesterCampus} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_52%]" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#052653]/95 via-[#073875]/80 to-[#073875]/25" />
            <div className="relative flex min-h-56 flex-wrap items-center justify-between gap-5 px-5 py-7 text-white sm:px-8 lg:min-h-52 lg:px-9">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[9px] font-extrabold uppercase tracking-[0.16em] text-cyan-100 backdrop-blur">
                  <span className={`h-2 w-2 rounded-full ${error ? 'bg-amber-300' : lastUpdated ? 'animate-pulse bg-emerald-300' : 'animate-pulse bg-amber-300'}`} />
                  {error ? 'Live data needs attention' : lastUpdated ? 'Live workspace overview' : 'Syncing your workspace'}
                </p>
                <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">{greeting}, <span className="text-amber-300">{firstName}</span>. <span aria-hidden="true">👋</span></h2>
                <p className="mt-1 max-w-2xl text-xs leading-5 text-blue-50 sm:text-sm">
                  Your requests, approvals, and assigned assets are together here. See what needs attention or start your next request.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('/items/catalog')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-[10px] font-bold text-white backdrop-blur transition hover:bg-white/20"
                  >
                    <Package className="h-4 w-4" />Browse catalog<ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={openNewRequest}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-[10px] font-extrabold text-blue-950 shadow-sm transition hover:-translate-y-0.5 hover:bg-amber-300"
                  >
                    <Plus className="h-4 w-4" />New request
                  </button>
                </div>
              </div>
              <div className="hidden max-w-[190px] text-right lg:block">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-white/90">BDU</p>
                <p className="mt-1 font-serif text-2xl font-bold italic leading-tight text-amber-300">Smart Store<br /><span className="text-cyan-100">Smart Service</span></p>
              </div>
            </div>
          </section>

          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard title="All requests" count={stats.total} subtitle="Across your workspace" icon={FileText} tone="text-blue-700" surface="border-blue-200 from-blue-50 via-white to-sky-50" onClick={() => navigate('/requests/my-requests')} />
            <MetricCard title="Pending" count={stats.pending} subtitle="Awaiting the next step" icon={Clock3} tone="text-emerald-700" surface="border-emerald-200 from-emerald-50 via-white to-green-50" onClick={() => navigate('/requests/my-approvals?filter=Pending')} />
            <MetricCard title="Approved" count={stats.approved} subtitle="Moving to fulfilment" icon={CheckCircle2} tone="text-violet-700" surface="border-violet-200 from-violet-50 via-white to-fuchsia-50" onClick={() => navigate('/requests/my-approvals?filter=Approved')} />
            <MetricCard title="Issued" count={stats.issued} subtitle="Fulfilled requests" icon={Package} tone="text-cyan-700" surface="border-cyan-200 from-cyan-50 via-white to-blue-50" onClick={() => navigate('/requests/my-approvals?filter=Approved')} />
            <MetricCard title="Rejected" count={stats.rejected} subtitle="Review the decision" icon={XCircle} tone="text-rose-600" surface="border-rose-200 from-rose-50 via-white to-red-50" onClick={() => navigate('/requests/my-approvals?filter=Needs%20attention')} />
          </section>

          <SmartCopilotPanel
            variant="requester-dashboard"
            currentUser={{ ...user, role: 'Requester' }}
            telemetryMetrics={{ pending: stats.pending, corrections: stats.corrections, approved: stats.approved, rejected: stats.rejected, attentionCount: stats.pending + stats.rejected }}
            realtimeEventCount={notifications.length}
            recommendedAction={copilotRecommendation.label}
            onRefresh={() => loadRequests(true)}
            onAction={() => navigate(copilotRecommendation.path)}
          />

          <div className="space-y-2">
            <div className="flex justify-end">
              <button type="button" onClick={() => selectNav('Fixed Asset Returns')} className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-[10px] font-bold text-blue-800 shadow-sm transition hover:bg-blue-50">Request fixed-asset return</button>
            </div>
            <RequesterAssetsPanel refreshToken={assetRefreshToken} />
          </div>

          <section className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]">
            <div id="request-activity" className="scroll-mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Recent request activity</h2>
                  <p className="mt-1 text-xs text-slate-500">The latest workflow changes tied to your account.</p>
                </div>
                <button
                  type="button"
                  onClick={() => selectNav('My Requests')}
                  className="text-xs font-bold text-blue-700 hover:text-blue-900"
                >
                  View all <ArrowRight className="inline h-3 w-3" />
                </button>
              </div>

              {loading ? (
                <div className="mt-5 space-y-3">
                  {[1, 2, 3].map((item) => (
                    <div key={item} className="h-12 animate-pulse rounded-lg bg-slate-100" />
                  ))}
                </div>
              ) : error ? (
                <div className="mt-5 flex items-start gap-3 rounded-xl bg-rose-50 p-4 text-xs text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-bold">Activity unavailable</p>
                    <p className="mt-1">{error}</p>
                    <button type="button" onClick={() => void loadRequests(true)} className="mt-2 inline-flex items-center gap-1 font-bold">
                      <RefreshCw className="h-3 w-3" />
                      Try again
                    </button>
                  </div>
                </div>
              ) : recentRequests.length === 0 ? (
                <div className="mt-5">
                  <EmptyState onCreate={() => navigate('/requests/create')} />
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-xs">
                    <thead className="border-b border-slate-100 text-[10px] uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-2 py-3">Request</th>
                        <th className="px-2 py-3">Materials</th>
                        <th className="px-2 py-3">Priority</th>
                        <th className="px-2 py-3">Status</th>
                        <th className="px-2 py-3">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentRequests.map((request) => (
                        <tr key={request._id || request.requestId} className="border-b border-slate-100 last:border-0">
                          <td className="px-2 py-3">
                            <button
                              type="button"
                              onClick={() => navigate(`/requests/my-requests${request.requestId ? `?search=${encodeURIComponent(request.requestId)}` : ''}`)}
                              aria-label={`View request ${request.requestId || 'details'}`}
                              className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:text-emerald-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                            >
                              {request.requestId || 'Pending ID'}
                              <ArrowRight className="h-3 w-3" />
                            </button>
                            <p className="mt-1 max-w-[180px] truncate text-[10px] font-medium text-slate-500">
                              {request.requestTitle || request.purpose || 'Material request'}
                            </p>
                          </td>
                          <td className="px-2 py-3 text-slate-600">
                            {request.items?.length || 0} item{request.items?.length === 1 ? '' : 's'}
                          </td>
                          <td className="px-2 py-3">
                            <span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-700">
                              {request.priority || 'Normal'}
                            </span>
                          </td>
                          <td className="px-2 py-3">
                            <StatusBadge status={request.status} />
                          </td>
                          <td className="px-2 py-3 text-slate-500">
                            {formatDate(request.createdAt || request.dateCreated)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Recommended next steps</h2>
                  <p className="mt-1 text-xs text-slate-500">Live actions based on your account activity.</p>
                </div>
                <Sparkles className="h-5 w-5 text-amber-500" />
              </div>

              <div className="mt-5 space-y-3">
                {workflowPendingCount > 0 && (
                  <button
                    type="button"
                    onClick={() => navigate('/requests/my-approvals?filter=Pending')}
                    className="flex w-full items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-3 text-left text-xs hover:bg-amber-100"
                  >
                    <span>
                      <b className="block text-amber-900">Follow up on approvals</b>
                      <span className="text-amber-700">
                        {workflowPendingCount} request{workflowPendingCount === 1 ? '' : 's'} in review
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-amber-700" />
                  </button>
                )}

                {stats.corrections > 0 && (
                  <button
                    type="button"
                    onClick={() => navigate('/requests/my-approvals?filter=Needs%20attention')}
                    className="flex w-full items-center justify-between rounded-xl border border-orange-200 bg-orange-50 p-3 text-left text-xs transition hover:bg-orange-100"
                  >
                    <span>
                      <b className="block text-orange-900">Update returned requests</b>
                      <span className="text-orange-700">{stats.corrections} request{stats.corrections === 1 ? '' : 's'} need a correction</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-orange-700" />
                  </button>
                )}

                {stats.rejected > 0 && (
                  <button
                    type="button"
                    onClick={() => navigate('/requests/my-approvals?filter=Needs%20attention')}
                    className="flex w-full items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-3 text-left text-xs hover:bg-rose-100"
                  >
                    <span>
                      <b className="block text-rose-900">Review rejected requests</b>
                      <span className="text-rose-700">Improve the next submission</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-rose-700" />
                  </button>
                )}

                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => selectNav('Notifications')}
                    className="flex w-full items-center justify-between rounded-xl border border-blue-200 bg-blue-50 p-3 text-left text-xs transition hover:bg-blue-100"
                  >
                    <span>
                      <b className="block text-blue-900">Review unread notifications</b>
                      <span className="text-blue-700">{unreadCount} update{unreadCount === 1 ? '' : 's'} from your workflow</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-blue-700" />
                  </button>
                )}

                {workflowPendingCount === 0 && stats.corrections === 0 && stats.rejected === 0 && unreadCount === 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
                    <b className="block">You are all caught up.</b>
                    <span className="mt-1 block">No requests or notifications need your attention right now.</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => navigate('/items/catalog')}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left text-xs hover:border-emerald-300 hover:bg-emerald-50"
                >
                  <span>
                    <b className="block text-slate-800">Check item availability</b>
                    <span className="text-slate-500">Browse the current catalog</span>
                  </span>
                  <Package className="h-4 w-4 text-emerald-700" />
                </button>
              </div>
            </div>
          </section>
        </div>}
        </div>

        <footer className="mx-auto mt-2 flex max-w-[1240px] flex-col gap-2 border-t border-slate-200 px-5 py-5 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div>
            <span className="font-bold text-[#164b37]">BDU Smart Store</span>
            <span className="mx-2 text-slate-300">|</span>
            <span>User workspace</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>Smart requests, clear approvals</span>
            <span className="hidden text-slate-300 sm:inline">|</span>
            <span>© {new Date().getFullYear()} Bahir Dar University</span>
          </div>
        </footer>
      </motion.main>
    </div>
  );
}
