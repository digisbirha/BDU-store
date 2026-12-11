import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Boxes,
  CalendarDays,
  CheckCircle2,
  CircleUserRound,
  Clock3,
  FileText,
  FileWarning,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PackageCheck,
  Plus,
  RefreshCw,
  Sparkles,
  UserRound,
  X,
  XCircle,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import useNotifications from '../../hooks/useNotifications';
import { getMyRequests } from '../../services/requestService';
import { REQUEST_STATUS } from '../../utils/constants';
import SmartCopilotPanel from '../SmartCopilotPanel';
import RequesterAssetsPanel from '../requester/RequesterAssetsPanel';
import MaterialReturnsPage from '../../pages/MaterialReturnsPage';
import AssetReturnsPage from '../../pages/AssetReturnsPage';
import MaterialLossReportsPage from '../../pages/MaterialLossReportsPage';
import bduLogo from '../../assets/logo.png';

const navItems = [
  ['Dashboard', LayoutDashboard],
  ['New Request', Plus],
  ['My Requests', FileText],
  ['Material Returns', PackageCheck],
  ['Fixed Asset Returns', Boxes],
  ['Loss Reports', FileWarning],
  ['My Approvals', CheckCircle2],
  ['Items Catalog', Package],
  ['Profile', UserRound],
  ['Notifications', Bell],
];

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
  pending_clerk_verification: 'bg-amber-50 text-amber-700 ring-amber-200',
  pending_head_approval: 'bg-amber-50 text-amber-700 ring-amber-200',
  submitted: 'bg-amber-50 text-amber-700 ring-amber-200',
  returned_for_correction: 'bg-orange-50 text-orange-700 ring-orange-200',
  approved_head: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  authorized: 'bg-teal-50 text-teal-700 ring-teal-200',
  assigned: 'bg-sky-50 text-sky-700 ring-sky-200',
  ready: 'bg-sky-50 text-sky-700 ring-sky-200',
  partially_issued: 'bg-blue-50 text-blue-700 ring-blue-200',
  issued: 'bg-blue-50 text-blue-700 ring-blue-200',
  completed: 'bg-blue-50 text-blue-700 ring-blue-200',
  rejected_head: 'bg-rose-50 text-rose-700 ring-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const STATUS_LABELS = {
  pending_clerk_verification: 'Under verification',
  pending_head_approval: 'Pending Head Approval',
  submitted: 'Pending Head Approval',
  returned_for_correction: 'Needs correction',
  approved_head: 'Head approved',
  authorized: 'Authorized',
  assigned: 'Assigned',
  ready: 'Ready for issue',
  partially_issued: 'Partially issued',
  issued: 'Issued',
  completed: 'Completed',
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

function MetricCard({ title, count, subtitle, icon: Icon, tone }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`text-xs font-bold ${tone}`}>{title}</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{count}</p>
          <p className="mt-2 text-[11px] text-slate-500">{subtitle}</p>
        </div>
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone
            .replace('text-', 'bg-')
            .replace('700', '100')
            .replace('600', '100')}`}
        >
          <Icon className={`h-5 w-5 ${tone}`} />
        </div>
      </div>
    </article>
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
  const { user, logout } = useAuth();
  const { notifications, unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const section = searchParams.get('section');
  const activeNav = section === 'material-returns' ? 'Material Returns' : section === 'fixed-asset-returns' ? 'Fixed Asset Returns' : section === 'loss-reports' ? 'Loss Reports' : 'Dashboard';
  const setActiveNav = (label) => {
    if (label === 'Material Returns' || label === 'Fixed Asset Returns' || label === 'Loss Reports') {
      const sectionByLabel = {
        'Material Returns': 'material-returns',
        'Fixed Asset Returns': 'fixed-asset-returns',
        'Loss Reports': 'loss-reports',
      };
      setSearchParams({ section: sectionByLabel[label] });
      return;
    }
    if (searchParams.has('section')) setSearchParams({}, { replace: true });
  };
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(() => localStorage.getItem('bdu-profile-photo') || '');

  const displayName = user?.name || 'User';

  useEffect(() => {
    const syncProfilePhoto = () => {
      setProfilePhoto(localStorage.getItem('bdu-profile-photo') || '');
    };

    window.addEventListener('storage', syncProfilePhoto);
    return () => window.removeEventListener('storage', syncProfilePhoto);
  }, []);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await getMyRequests();
      setRequests(Array.isArray(response.data?.data) ? response.data.data : []);
      setLastUpdated(new Date());
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'We could not load your request activity.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const refreshTimer = window.setTimeout(loadRequests, 0);
    const refreshInterval = window.setInterval(loadRequests, 60000);

    return () => {
      window.clearTimeout(refreshTimer);
      window.clearInterval(refreshInterval);
    };
  }, [loadRequests]);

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
              REQUEST_STATUS.RETURNED_FOR_CORRECTION,
            ].includes(status)
          ) {
            result.pending += 1;
          }

          if (
            [
              REQUEST_STATUS.HEAD_APPROVED,
              REQUEST_STATUS.AUTHORIZED,
              REQUEST_STATUS.ASSIGNED,
              REQUEST_STATUS.READY,
              REQUEST_STATUS.PARTIALLY_ISSUED,
              REQUEST_STATUS.ISSUED,
            ].includes(status)
          ) {
            result.approved += 1;
          }

          if (status === REQUEST_STATUS.HEAD_REJECTED) {
            result.rejected += 1;
          }

          if ([REQUEST_STATUS.ISSUED, REQUEST_STATUS.COMPLETED].includes(status)) {
            result.issued += 1;
          }

          return result;
        },
        { total: 0, pending: 0, approved: 0, rejected: 0, issued: 0 },
      ),
    [requests],
  );

  const recentRequests = requests.slice(0, 5);
  const openNewRequest = () => {
    setActiveNav('New Request');
    setMobileNavOpen(false);
    navigate('/requests/create', { viewTransition: true });
  };

  const selectNav = (label) => {
    setActiveNav(label);
    setMobileNavOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);

    if (label === 'Dashboard') {
      setActiveNav('Dashboard');
      void loadRequests();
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

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="ux-shell flex min-h-screen text-slate-800">
      <aside className="ux-sidebar hidden w-56 shrink-0 flex-col text-white md:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1">
            <img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" />
          </div>
          <div>
            <p className="text-[11px] font-black tracking-[0.18em] text-emerald-200 uppercase">BDU</p>
            <p className="text-[10px] text-emerald-100">User workspace</p>
          </div>
        </div>

        <nav aria-label="Requester navigation" className="flex-1 space-y-1 overflow-y-auto px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => selectNav(label)}
              aria-current={activeNav === label ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[11px] font-semibold ${
                activeNav === label
                  ? 'bg-white/12 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.15)]'
                  : 'text-emerald-50 hover:bg-white/8'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
              {label === 'My Approvals' && stats.pending > 0 && (
                <span className="ml-auto rounded-full bg-amber-400 px-2 py-0.5 text-[10px] text-slate-950">
                  {stats.pending}
                </span>
              )}
              {label === 'Notifications' && unreadCount > 0 && <span className="ml-auto rounded-full bg-rose-400 px-2 py-0.5 text-[10px] text-white">{unreadCount}</span>}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold text-white hover:text-emerald-200"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </aside>

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 md:hidden"
          role="presentation"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="ux-sidebar flex h-full w-72 flex-col p-4 text-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-4">
              <span className="text-sm font-black">User navigation</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-2 hover:bg-white/10"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav aria-label="Requester navigation" className="min-h-0 flex-1 space-y-1 overflow-y-auto py-5">
              {navItems.map(([label, Icon]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => selectNav(label)}
                  aria-current={activeNav === label ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-semibold ${
                    activeNav === label ? 'bg-emerald-700 text-white' : 'text-emerald-50 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                  {label === 'My Approvals' && stats.pending > 0 && <span className="ml-auto rounded-full bg-amber-400 px-2 py-0.5 text-[10px] text-slate-950">{stats.pending}</span>}
                  {label === 'Notifications' && unreadCount > 0 && <span className="ml-auto rounded-full bg-rose-400 px-2 py-0.5 text-[10px] text-white">{unreadCount}</span>}
                </button>
              ))}
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 border-t border-white/15 px-2 pt-4 text-xs font-semibold"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </aside>
        </div>
      )}

      <motion.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="min-w-0 flex-1"
      >
        <header className="ux-topbar flex min-h-[72px] items-center justify-between px-4 sm:px-5 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((value) => !value)}
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 md:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div>
              <div className="ux-breadcrumb">
                <span>Dashboard</span>
                <span>›</span>
                <span className="current">{activeNav === 'Dashboard' ? 'Overview' : activeNav}</span>
              </div>

              <h1 className="mt-2 text-xl font-extrabold text-[#164b37]">
                {activeNav === 'Dashboard' ? 'Your user command center' : activeNav}
              </h1>
              <p className="text-[11px] text-slate-500">Welcome back, {displayName}.</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden items-center gap-2 text-[10px] text-slate-500 sm:flex">
              <CalendarDays className="h-4 w-4" />
              <b>{formatDate(new Date())}</b>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((value) => !value)}
                className="relative rounded-xl p-2 hover:bg-slate-100"
                aria-label="Open notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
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
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((value) => !value)}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm hover:border-emerald-300"
                aria-label="Open profile menu"
              >
                <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-emerald-200 bg-emerald-50">
                  {profilePhoto ? (
                    <img src={profilePhoto} alt="User profile" className="h-full w-full object-cover" />
                  ) : (
                    <CircleUserRound className="h-6 w-6 text-emerald-700" />
                  )}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-500">Signed in</p>
                  <p className="text-xs font-extrabold text-slate-800">{displayName}</p>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-14 z-30 w-56 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                    <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-emerald-200 bg-emerald-50">
                      {profilePhoto ? (
                        <img src={profilePhoto} alt="User profile" className="h-full w-full object-cover" />
                      ) : (
                        <CircleUserRound className="h-6 w-6 text-emerald-700" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">{displayName}</p>
                      <p className="text-[10px] text-slate-500">Requester</p>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/profile');
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      View profile
                      <ArrowRight className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/notifications');
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Notifications
                      <Bell className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Logout
                      <LogOut className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {activeNav === 'Material Returns' ? <MaterialReturnsPage embedded /> : activeNav === 'Fixed Asset Returns' ? <AssetReturnsPage embedded /> : activeNav === 'Loss Reports' ? <MaterialLossReportsPage embedded /> : <div className="mx-auto max-w-[1240px] space-y-5 p-5 lg:p-8">
          <section className="flex flex-col justify-between gap-4 rounded-2xl bg-[#164b37] p-6 text-white shadow-lg sm:flex-row sm:items-center">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200">
                Live workflow overview
              </p>
              <h2 className="mt-2 text-2xl font-black">Move materials forward with confidence.</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-50/80">
                See what needs your attention, create a complete request, and follow it from approval to issue.
              </p>
              <p className="mt-3 text-[10px] font-semibold text-emerald-200/80">
                {lastUpdated
                  ? `Synced ${lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                  : 'Syncing live request activity...'}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void loadRequests()}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-300/40 bg-white/10 px-4 py-3 text-xs font-extrabold text-white hover:bg-white/20 disabled:cursor-wait disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Refreshing...' : 'Refresh data'}
              </button>

              <button
                type="button"
                onClick={openNewRequest}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#f6c453] px-4 py-3 text-xs font-extrabold text-[#26351b] hover:bg-[#ffd66f]"
              >
                <Plus className="h-4 w-4" />
                New material request
              </button>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard title="All requests" count={stats.total} subtitle="Across your workspace" icon={FileText} tone="text-emerald-700" />
            <MetricCard title="Pending" count={stats.pending} subtitle="Awaiting approval" icon={Clock3} tone="text-amber-600" />
            <MetricCard title="Approved" count={stats.approved} subtitle="Ready for fulfilment" icon={CheckCircle2} tone="text-sky-700" />
            <MetricCard title="Issued" count={stats.issued} subtitle="Already fulfilled" icon={Package} tone="text-blue-700" />
            <MetricCard title="Rejected" count={stats.rejected} subtitle="Review and improve" icon={XCircle} tone="text-rose-600" />
          </section>

          <SmartCopilotPanel
            currentUser={{ ...user, role: 'Requester' }}
            telemetryMetrics={{ pending: stats.pending, approved: stats.approved, rejected: stats.rejected }}
            realtimeEventCount={0}
            onAction={() => navigate(stats.pending ? '/requests/my-approvals' : '/requests/create')}
          />

          <div className="space-y-2">
            <div className="flex justify-end">
              <button type="button" onClick={() => selectNav('Fixed Asset Returns')} className="rounded-md border border-emerald-200 bg-white px-3 py-2 text-[10px] font-bold text-emerald-800 hover:bg-emerald-50">Request fixed-asset return</button>
            </div>
            <RequesterAssetsPanel />
          </div>

          <section className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Recent request activity</h2>
                  <p className="mt-1 text-xs text-slate-500">The latest workflow changes tied to your account.</p>
                </div>
                <button
                  type="button"
                  onClick={() => selectNav('My Requests')}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-900"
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
                    <button type="button" onClick={() => void loadRequests()} className="mt-2 inline-flex items-center gap-1 font-bold">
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
                          <td className="px-2 py-3 font-bold text-slate-800">
                            {request.requestId || 'Pending ID'}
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
                  <h2 className="text-sm font-extrabold text-slate-900">Attention queue</h2>
                  <p className="mt-1 text-xs text-slate-500">Small actions that keep work moving.</p>
                </div>
                <Sparkles className="h-5 w-5 text-amber-500" />
              </div>

              <div className="mt-5 space-y-3">
                {stats.pending > 0 && (
                  <button
                    type="button"
                    onClick={() => navigate('/requests/my-approvals')}
                    className="flex w-full items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-3 text-left text-xs hover:bg-amber-100"
                  >
                    <span>
                      <b className="block text-amber-900">Follow up on approvals</b>
                      <span className="text-amber-700">
                        {stats.pending} request{stats.pending === 1 ? '' : 's'} in review
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-amber-700" />
                  </button>
                )}

                {stats.rejected > 0 && (
                  <button
                    type="button"
                    onClick={() => selectNav('Request History')}
                    className="flex w-full items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-3 text-left text-xs hover:bg-rose-100"
                  >
                    <span>
                      <b className="block text-rose-900">Review rejected requests</b>
                      <span className="text-rose-700">Improve the next submission</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-rose-700" />
                  </button>
                )}

                {stats.pending === 0 && stats.rejected === 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
                    <b className="block">You are all caught up.</b>
                    <span className="mt-1 block">Start a new request whenever your department needs materials.</span>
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
