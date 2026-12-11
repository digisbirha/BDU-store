import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Bell, CalendarDays, Check, CheckCircle2, ChevronDown, CircleUserRound, Clock3, FileText, FileWarning, Info, LayoutDashboard, LogOut, Menu, Package, Plus, RefreshCw, RotateCcw, Search, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import notificationService from '../../services/notificationService';
import bduLogo from '../../assets/logo.png';
import RequesterPageFooter from '../../components/layout/RequesterPageFooter';

const navItems = [['Dashboard', LayoutDashboard], ['New Request', Plus], ['My Requests', FileText], ['Material Returns', RotateCcw], ['Loss Reports', FileWarning], ['My Approvals', CheckCircle2], ['Items Catalog', Package], ['Profile', UserRound]];
const fieldClass = 'rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';
const typeOptions = ['Approval', 'Pending', 'Completed', 'Issue', 'Rejected', 'Information', 'Alert'];

const typeColors = {
  Approval: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  Completed: 'bg-sky-50 text-sky-700 ring-sky-200',
  Issue: 'bg-violet-50 text-violet-700 ring-violet-200',
  Rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  Information: 'bg-blue-50 text-blue-700 ring-blue-200',
  Alert: 'bg-orange-50 text-orange-700 ring-orange-200',
};

function Metric({ title, value, subtitle, icon: Icon, tone }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-black text-slate-900">{value}</p>
          <p className="mt-1 text-[11px] text-slate-500">{subtitle}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></div>
      </div>
    </div>
  );
}

function TypeBadge({ value }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${typeColors[value] || 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{value}</span>;
}

function formatDate(value) {
  if (!value) return 'Recently';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recently';

  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function normalizeNotification(notification) {
  const rawType = notification.type || 'Information';
  const normalizedType = rawType.toLowerCase().includes('reject') ? 'Rejected'
    : rawType.toLowerCase().includes('approve') ? 'Approval'
      : rawType.toLowerCase().includes('issue') ? 'Issue'
        : rawType.toLowerCase().includes('complete') ? 'Completed'
          : rawType.toLowerCase().includes('pending') ? 'Pending'
            : rawType.toLowerCase().includes('alert') ? 'Alert'
              : 'Information';

  return {
    id: notification._id || notification.id,
    title: notification.title || 'Workflow update',
    detail: notification.message || notification.detail || 'You have a new update in your workspace.',
    type: normalizedType,
    date: notification.createdAt || notification.date || new Date().toISOString(),
    read: Boolean(notification.read),
    icon: normalizedType === 'Rejected' ? AlertTriangle
      : normalizedType === 'Completed' ? CheckCircle2
        : normalizedType === 'Issue' ? Clock3
          : normalizedType === 'Approval' ? CheckCircle2
            : normalizedType === 'Alert' ? Info
              : Bell,
  };
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [profilePhoto] = useState(() => localStorage.getItem('bdu-profile-photo') || '');
  const [notifications, setNotifications] = useState([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');
  const [selectedId, setSelectedId] = useState(null);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    setLoading(true);
    setNotice('');

    try {
      const { data } = await notificationService.list();
      const liveNotifications = (Array.isArray(data?.data) ? data.data : []).map(normalizeNotification);
      setNotifications(liveNotifications);
      setSelectedId((current) => {
        if (!liveNotifications.length) return null;
        if (current && liveNotifications.some((item) => item.id === current)) return current;
        return liveNotifications[0].id;
      });
    } catch {
      setNotice('Unable to load live workflow notifications.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadNotifications(true);
  }, []);

  const unread = notifications.filter((item) => !item.read).length;

  const visible = useMemo(() => notifications.filter((item) => {
    const haystack = `${item.title} ${item.detail}`.toLowerCase();
    const matchesQuery = haystack.includes(query.toLowerCase());
    const matchesStatus = status === 'All' || (status === 'Unread' ? !item.read : item.read);
    const matchesType = type === 'All' || item.type === type;
    return matchesQuery && matchesStatus && matchesType;
  }), [notifications, query, status, type]);

  useEffect(() => {
    if (!visible.length) {
      setSelectedId(null);
      return;
    }

    setSelectedId((current) => {
      if (current && visible.some((item) => item.id === current)) return current;
      return visible[0].id;
    });
  }, [visible]);

  const metrics = useMemo(() => {
    const total = notifications.length;
    const thisMonth = notifications.filter((item) => {
      const date = new Date(item.date);
      const now = new Date();
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }).length;
    const read = notifications.filter((item) => item.read).length;
    return {
      total,
      unread,
      read,
      thisMonth,
    };
  }, [notifications, unread]);

  const selectedNotification = visible.find((item) => item.id === selectedId) || notifications.find((item) => item.id === selectedId) || null;

  const markAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((current) => current.map((item) => ({ ...item, read: true })));
      setNotice('All notifications have been marked as read.');
    } catch {
      setNotice('Notifications could not be updated.');
    }
  };

  const markAsRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setNotifications((current) => current.map((item) => item.id === id ? { ...item, read: true } : item));
      setNotice('Notification marked as read.');
    } catch {
      setNotice('Notification could not be updated.');
    }
  };

  const clear = () => {
    setQuery('');
    setStatus('All');
    setType('All');
  };

  const selectNav = (label) => {
    if (label === 'Dashboard') navigate('/dashboard');
    if (label === 'New Request') navigate('/requests/create');
    if (label === 'My Requests') navigate('/requests/my-requests');
    if (label === 'Material Returns') navigate('/dashboard?section=material-returns');
    if (label === 'Loss Reports') navigate('/dashboard?section=loss-reports');
    if (label === 'My Approvals') navigate('/requests/my-approvals');
    if (label === 'Items Catalog') navigate('/items/catalog');
    if (label === 'Profile') navigate('/profile');
  };

  const signOut = () => {
    logout();
    navigate('/login');
  };

  const name = user?.name || 'Authenticated user';

  return (
    <div className="flex min-h-screen bg-[#f8fbfa] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#124a35] text-white md:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button key={label} type="button" onClick={() => selectNav(label)} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[11px] font-semibold text-emerald-50 hover:bg-white/10">
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
          <div className="my-5 border-t border-white/15" />
          <button type="button" onClick={() => selectNav('Notifications')} className="flex w-full items-center gap-3 rounded-lg bg-[#2ca653] px-3 py-3 text-left text-[11px] font-semibold text-white shadow-sm">
            <Bell className="h-4 w-4" />
            Notifications
            <span className="ml-auto rounded-full bg-blue-500 px-2 py-0.5 text-[10px]">{unread}</span>
          </button>
        </nav>

        <button type="button" onClick={signOut} className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold">
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-9">
          <div className="flex items-center gap-4">
            <Menu className="h-5 w-5 text-slate-500 md:hidden" />
            <div>
              <p className="text-[11px] font-bold text-slate-500">User workspace</p>
              <h1 className="text-xl font-extrabold text-[#164b37]">Notifications</h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-2 text-[10px] sm:flex">
              <CalendarDays className="h-4 w-4 text-slate-500" />
              <b>{new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date())}</b>
            </div>

            <div className="flex items-center gap-2 border-l border-slate-200 pl-4">
              <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-emerald-100">
                {profilePhoto ? <img src={profilePhoto} alt="Profile" className="h-full w-full object-cover" /> : <CircleUserRound className="h-5 w-5 text-emerald-700" />}
              </div>
              <div className="hidden text-left text-[10px] sm:block">
                <b>{name}</b>
                <p className="text-slate-500">Requester</p>
              </div>
              <ChevronDown className="h-3 w-3 text-slate-500" />
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] space-y-5 p-5 lg:p-8">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-2xl font-black text-slate-900">Notification center</h2>
              <p className="mt-1 text-sm text-slate-500">Stay updated with the latest approvals, items, and workflow events across your workspace.</p>
            </div>
            <button type="button" onClick={() => void loadNotifications(true)} disabled={refreshing} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-wait disabled:opacity-50">
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          {notice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              {notice}
            </div>
          )}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric title="All" value={metrics.total} subtitle="Notifications in total" icon={Bell} tone="bg-emerald-50 text-emerald-600" />
            <Metric title="Unread" value={metrics.unread} subtitle="Need your attention" icon={FileText} tone="bg-blue-50 text-blue-600" />
            <Metric title="This month" value={metrics.thisMonth} subtitle="New activity" icon={Info} tone="bg-amber-50 text-amber-600" />
            <Metric title="Read" value={metrics.read} subtitle="Already reviewed" icon={CheckCircle2} tone="bg-violet-50 text-violet-600" />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="grid gap-3 lg:grid-cols-[1.5fr_0.8fr_0.8fr_auto_auto] lg:items-center">
              <label className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search notifications..." className={`${fieldClass} w-full pl-9`} />
              </label>

              <select value={status} onChange={(event) => setStatus(event.target.value)} className={fieldClass}>
                <option>All</option>
                <option>Unread</option>
                <option>Read</option>
              </select>

              <select value={type} onChange={(event) => setType(event.target.value)} className={fieldClass}>
                <option>All</option>
                {typeOptions.map((option) => <option key={option}>{option}</option>)}
              </select>

              <button type="button" onClick={clear} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100">Clear</button>
              <button type="button" onClick={markAllRead} className="rounded-xl bg-[#164b37] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#123e2e]">Mark all read</button>
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-[1.1fr_1.4fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              <div className="mb-3 flex items-center justify-between px-2 pt-1">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Inbox</h3>
                  <p className="text-[11px] text-slate-500">{visible.length} result{visible.length === 1 ? '' : 's'}</p>
                </div>
              </div>

              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((item) => (
                    <div key={item} className="animate-pulse rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="h-3 w-20 rounded bg-slate-200" />
                      <div className="mt-3 h-4 w-3/4 rounded bg-slate-200" />
                      <div className="mt-2 h-3 w-1/2 rounded bg-slate-200" />
                    </div>
                  ))}
                </div>
              ) : visible.length === 0 ? (
                <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <Bell className="h-10 w-10 text-slate-300" />
                  <h4 className="mt-4 text-sm font-extrabold text-slate-800">No notifications match your filters</h4>
                  <p className="mt-2 max-w-xs text-xs leading-5 text-slate-500">Try changing your search, status, or type to see more updates from your workspace.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {visible.map((item) => {
                    const Icon = item.icon;
                    const isSelected = selectedId === item.id;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(item.id);
                          if (!item.read) void markAsRead(item.id);
                        }}
                        className={`w-full rounded-2xl border p-4 text-left transition ${isSelected ? 'border-emerald-300 bg-emerald-50/50 shadow-sm' : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${typeColors[item.type] || 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
                            <Icon className="h-4 w-4" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-extrabold text-slate-900">{item.title}</p>
                              {!item.read && <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] font-bold text-white">New</span>}
                            </div>
                            <p className="mt-1 text-xs text-slate-600 line-clamp-2">{item.detail}</p>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <TypeBadge value={item.type} />
                              <span className="text-[10px] font-medium text-slate-500">{formatDate(item.date)}</span>
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              {selectedNotification ? (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">Selected item</p>
                      <h3 className="mt-2 text-xl font-black text-slate-900">{selectedNotification.title}</h3>
                    </div>
                    <TypeBadge value={selectedNotification.type} />
                  </div>

                  <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Activity</span>
                      <span className="text-[10px] text-slate-500">{formatDate(selectedNotification.date)}</span>
                    </div>

                    <p className="mt-3 text-sm leading-6 text-slate-700">{selectedNotification.detail}</p>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Status</p>
                      <p className="mt-2 text-sm font-bold text-slate-900">{selectedNotification.read ? 'Read' : 'Unread'}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Type</p>
                      <p className="mt-2 text-sm font-bold text-slate-900">{selectedNotification.type}</p>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    {!selectedNotification.read && (
                      <button type="button" onClick={() => void markAsRead(selectedNotification.id)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700">
                        <Check className="h-4 w-4" />
                        Mark as read
                      </button>
                    )}
                    <button type="button" onClick={() => void loadNotifications(true)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">
                      <RefreshCw className="h-4 w-4" />
                      Refresh data
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <FileText className="h-10 w-10 text-slate-300" />
                  <h3 className="mt-4 text-sm font-extrabold text-slate-800">No notification selected</h3>
                  <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500">Choose an item from the inbox to view the full notification details.</p>
                </div>
              )}
            </div>
          </section>
        </div>
        <RequesterPageFooter />
      </main>
    </div>
  );
}
