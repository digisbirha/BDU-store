import { useMemo, useState } from 'react';
import { Bell, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Filter, RefreshCw, XCircle } from 'lucide-react';

const isImportant = (notification) => {
  const text = `${notification.type || ''} ${notification.title || ''} ${notification.request?.status || ''}`.toLowerCase();
  return text.includes('pending') || text.includes('approval') || text.includes('review');
};

const notificationIcon = (notification) => {
  const text = `${notification.type || ''} ${notification.title || ''} ${notification.request?.status || ''}`.toLowerCase();
  if (text.includes('reject')) return XCircle;
  if (text.includes('approv') || text.includes('authoriz')) return CheckCircle2;
  if (isImportant(notification)) return Clock3;
  return Bell;
};

const formatDate = (value) => value
  ? new Date(value).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  : 'Recently';

const getErrorMessage = (error) => error?.response?.data?.message || error?.message || 'Notifications could not be updated.';

export default function HeadNotificationsWorkspace({
  notifications = [],
  unreadCount = 0,
  pagination = { page: 1, limit: 25, total: 0, pages: 0 },
  loading = false,
  error,
  onRefresh,
  onPageChange,
  onMarkRead,
  onMarkAllRead,
  department,
}) {
  const [tab, setTab] = useState('All');
  const [query, setQuery] = useState('');
  const [actionError, setActionError] = useState('');
  const importantCount = notifications.filter(isImportant).length;
  const visible = useMemo(() => notifications.filter((notification) => {
    const important = isImportant(notification);
    const matchesTab = tab === 'All'
      || (tab === 'Unread' ? !notification.read : important);
    const searchableText = `${notification.title || ''} ${notification.message || ''} ${notification.type || ''} ${notification.request?.requestCode || ''} ${notification.sender?.name || notification.senderLabel || ''}`.toLowerCase();
    return matchesTab && searchableText.includes(query.trim().toLowerCase());
  }), [notifications, query, tab]);
  const pageCount = Math.max(pagination.pages || Math.ceil(pagination.total / Math.max(pagination.limit, 1)), 1);
  const errorMessage = error ? getErrorMessage(error) : '';

  const markRead = async (id) => {
    setActionError('');
    try {
      await onMarkRead(id);
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    }
  };

  const markAllRead = async () => {
    setActionError('');
    try {
      await onMarkAllRead();
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    }
  };

  const refresh = async () => {
    setActionError('');
    try {
      await onRefresh();
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    }
  };

  return (
    <div className="min-h-[calc(100vh-72px)] bg-[#f7faff] px-5 py-6 lg:px-8">
      <div className="mx-auto max-w-[1180px] space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Head workflow inbox · {department || 'Department unavailable'}</p>
            <h2 className="mt-1 text-2xl font-extrabold text-[#2b2050]">Notifications</h2>
            <p className="mt-1 text-xs text-slate-500">Database-backed workflow updates for your account.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => void refresh()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-700 disabled:opacity-50">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />Refresh
            </button>
            <button type="button" onClick={markAllRead} disabled={loading || unreadCount === 0} className="inline-flex items-center gap-2 rounded-lg bg-[#2b2050] px-3 py-2 text-[10px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
              <Check className="h-3.5 w-3.5" />Mark all read
            </button>
          </div>
        </div>

        {(errorMessage || actionError) && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
            <span>{actionError || errorMessage}</span>
            {errorMessage && <button type="button" onClick={() => void refresh()} className="font-bold underline">Retry</button>}
          </div>
        )}

        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-[10px] font-bold uppercase text-blue-700">All notifications</p>
            <p className="mt-2 text-3xl font-black text-blue-900">{pagination.total}</p>
            <p className="mt-1 text-[10px] text-blue-700">Stored for your account</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-[10px] font-bold uppercase text-amber-700">Unread</p>
            <p className="mt-2 text-3xl font-black text-amber-900">{unreadCount}</p>
            <p className="mt-1 text-[10px] text-amber-700">Needs attention</p>
          </div>
          <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
            <p className="text-[10px] font-bold uppercase text-violet-700">Important on this page</p>
            <p className="mt-2 text-3xl font-black text-violet-900">{importantCount}</p>
            <p className="mt-1 text-[10px] text-violet-700">Approval or review updates</p>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-5 pt-4">
            <div className="flex gap-5">
              {[
                ['All', pagination.total],
                ['Unread', unreadCount],
                ['Important', importantCount],
              ].map(([name, count]) => (
                <button key={name} type="button" onClick={() => setTab(name)} aria-pressed={tab === name} className={`border-b-2 pb-3 text-[10px] font-bold ${tab === name ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500'}`}>
                  {name}<span className="ml-2 rounded-full bg-slate-100 px-1.5 py-0.5 text-[8px]">{count}</span>
                </button>
              ))}
            </div>
            <label className="relative ml-auto mb-2 block w-full max-w-xs">
              <Filter className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search notifications" className="h-8 w-full rounded-md border border-slate-200 pl-8 pr-3 text-[10px]" />
            </label>
          </div>

          <div>
            {loading && notifications.length === 0
              ? <div role="status" className="px-5 py-14 text-center text-xs text-slate-500">Loading notifications from the database…</div>
              : visible.length === 0
                ? <div className="px-5 py-14 text-center text-xs text-slate-500">{errorMessage ? 'Notifications are unavailable until the connection is restored.' : 'No notifications match this view.'}</div>
                : visible.map((notification) => {
                  const read = Boolean(notification.read);
                  const Icon = notificationIcon(notification);
                  return (
                    <button
                      key={notification._id}
                      type="button"
                      onClick={() => { if (!read) void markRead(notification._id); }}
                      disabled={read}
                      className={`flex w-full items-start gap-3 border-b border-slate-100 px-5 py-4 text-left transition hover:bg-blue-50/50 disabled:cursor-default ${read ? 'opacity-70' : ''}`}
                    >
                      <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${read ? 'bg-slate-300' : 'bg-blue-600'}`} />
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${isImportant(notification) ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-slate-800">
                          {notification.title || 'BDU Store update'}
                          {!read && <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[8px] text-white">New</span>}
                        </span>
                        <span className="mt-1 block text-[10px] text-slate-500">{notification.message || 'An update is available.'}</span>
                        {(notification.request?.requestCode || notification.sender?.name || notification.senderLabel) && (
                          <span className="mt-1 block text-[9px] font-semibold text-slate-400">
                            {[notification.request?.requestCode, notification.sender?.name || notification.senderLabel].filter(Boolean).join(' · ')}
                          </span>
                        )}
                      </span>
                      <time className="shrink-0 text-[9px] text-slate-500">{formatDate(notification.createdAt)}</time>
                    </button>
                  );
                })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-[10px] text-slate-500">
            <span>Showing {visible.length} of {pagination.total} notification records</span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => onPageChange(Math.max(1, pagination.page - 1))} disabled={loading || pagination.page <= 1} aria-label="Previous notifications page" className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
              <span className="min-w-20 text-center font-semibold">Page {pagination.page} of {pageCount}</span>
              <button type="button" onClick={() => onPageChange(Math.min(pageCount, pagination.page + 1))} disabled={loading || pagination.page >= pageCount} aria-label="Next notifications page" className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
