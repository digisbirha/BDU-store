import { useMemo, useState } from 'react';
import { Archive, Check, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, FileText, Folder, Info, RefreshCw, Settings2 } from 'lucide-react';
import notificationService from '../../services/notificationService';
import useNotifications from '../../hooks/useNotifications';

const tabs = ['All', 'Unread', 'Requests', 'Approvals', 'Issues', 'Transactions', 'System'];
const categoryFor = (type) => type?.startsWith('request_') ? 'Requests' : ['approval_decision', 'request_authorized'].includes(type) ? 'Approvals' : ['items_issued', 'asset_assigned', 'out_of_stock', 'asset_lost'].includes(type) ? 'Issues' : type === 'transaction_recorded' ? 'Transactions' : 'System';
const iconFor = (type) => type === 'transaction_recorded' ? RefreshCw : ['approval_decision', 'request_authorized', 'account_approved'].includes(type) ? CheckCircle2 : ['items_issued', 'asset_assigned'].includes(type) ? ClipboardList : type === 'document_generated' ? Folder : ['out_of_stock', 'asset_lost'].includes(type) ? Info : type?.startsWith('account_') ? Settings2 : FileText;
const timeFor = (value) => value ? new Date(value).toLocaleString() : '-';
const titleFor = (notification) => notification.title || notification.type?.replaceAll('_', ' ') || 'Notification';

function IconBox({ Icon, unread }) {
  return <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${unread ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-500'}`}><Icon className="h-5 w-5" /></span>;
}

export default function ClerkNotificationsView() {
  const [page, setPage] = useState(1);
  const { notifications, unreadCount, pagination, loading, markRead, markAllRead, refresh } = useNotifications({ page, limit: 10 });
  const [tab, setTab] = useState('All');
  const [status, setStatus] = useState('All');
  const [category, setCategory] = useState('All');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const totalPages = Math.max(1, pagination.pages || 1);
  const setTabAndReset = (value) => { setTab(value); setPage(1); };
  const setStatusAndReset = (value) => { setStatus(value); setPage(1); };
  const setCategoryAndReset = (value) => { setCategory(value); setPage(1); };

  const counts = useMemo(() => tabs.reduce((result, item) => ({ ...result, [item]: item === 'All' ? notifications.length : item === 'Unread' ? unreadCount : notifications.filter((notification) => categoryFor(notification.type) === item).length }), {}), [notifications, unreadCount]);
  const visible = useMemo(() => notifications.filter((notification) => {
    const group = categoryFor(notification.type);
    const matchesTab = tab === 'All' || (tab === 'Unread' ? !notification.read : group === tab);
    const matchesStatus = status === 'All' || (status === 'Unread' ? !notification.read : notification.read);
    return matchesTab && matchesStatus && (category === 'All' || group === category);
  }), [notifications, tab, status, category]);

  const run = async (operation, successMessage) => {
    setError('');
    setNotice('');
    try {
      await operation();
      setNotice(successMessage);
    } catch (operationError) {
      setError(operationError?.response?.data?.message || 'Notification update could not be completed.');
    }
  };

  const readNotification = async (notification) => {
    if (notification.read || busyId) return;
    setBusyId(notification._id);
    await run(() => markRead(notification._id), 'Notification marked as read.');
    setBusyId('');
  };

  const archive = async (notification) => {
    if (busyId || !window.confirm('Archive this notification?')) return;
    setBusyId(notification._id);
    await run(async () => { await notificationService.archive(notification._id); await refresh(); }, 'Notification archived.');
    setBusyId('');
  };

  const refreshNotifications = () => run(refresh, 'Notifications refreshed.');
  const markEverythingRead = () => run(markAllRead, 'All notifications marked as read.');

  return <div className="mx-auto max-w-[1180px] space-y-4 p-4 lg:p-6"><div><p className="text-[10px] font-bold text-emerald-700">Dashboard <span className="px-1 text-slate-400">/</span> Notifications</p><h2 className="mt-1 text-2xl font-extrabold text-[#174d32]">Notifications</h2><p className="mt-1 text-[11px] text-slate-500">Live workflow notifications from the BDU Smart Store.</p></div><section className="rounded-lg border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 pt-3"><div className="flex gap-4 overflow-x-auto text-[10px] font-bold">{tabs.map((item) => <button key={item} type="button" onClick={() => setTabAndReset(item)} className={`shrink-0 border-b-2 px-1 pb-3 ${tab === item ? 'border-emerald-700 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>{item}{item === 'Unread' ? ` (${counts[item]})` : item !== 'All' ? ` (${counts[item]})` : ''}</button>)}</div><div className="mb-2 flex gap-2"><button type="button" onClick={markEverythingRead} disabled={!unreadCount || loading} className="inline-flex shrink-0 items-center gap-1 rounded border border-emerald-200 px-2 py-1.5 text-[9px] font-bold text-emerald-700 disabled:opacity-40"><Check className="h-3 w-3" />Mark all as read</button><button type="button" onClick={refreshNotifications} disabled={loading} aria-label="Refresh notifications" title="Refresh notifications" className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /></button></div></div><div className="flex flex-wrap gap-2 border-b border-slate-100 px-4 py-3 text-[10px]"><label className="font-bold">Read state<select value={status} onChange={(event) => setStatusAndReset(event.target.value)} className="ml-2 h-8 rounded-md border border-slate-200 bg-white px-2 font-normal"><option value="All">All</option><option value="Unread">Unread</option><option value="Read">Read</option></select></label><label className="font-bold">Category<select value={category} onChange={(event) => setCategoryAndReset(event.target.value)} className="ml-2 h-8 rounded-md border border-slate-200 bg-white px-2 font-normal"><option value="All">All</option>{tabs.slice(2).map((item) => <option key={item} value={item}>{item}</option>)}</select></label></div>{(error || notice) && <p role={error ? 'alert' : 'status'} className={`mx-4 mt-3 rounded-md px-3 py-2 text-[10px] font-semibold ${error ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>{error || notice}</p>}<div className="divide-y divide-slate-100">{loading && !notifications.length ? <p className="px-4 py-12 text-center text-xs text-slate-500">Loading notifications...</p> : visible.length ? visible.map((notification) => { const Icon = iconFor(notification.type); return <article key={notification._id} className={`flex items-start gap-3 px-4 py-4 transition hover:bg-slate-50 ${!notification.read ? 'bg-emerald-50/30' : ''}`}><span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${notification.read ? 'bg-slate-200' : 'bg-emerald-500'}`} /><IconBox Icon={Icon} unread={!notification.read} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className={`text-xs capitalize ${notification.read ? 'font-semibold text-slate-700' : 'font-extrabold text-slate-900'}`}>{titleFor(notification)}</h3><p className="mt-1 text-[11px] text-slate-600">{notification.message || 'No additional details.'}</p></div><span className="whitespace-nowrap text-[10px] text-slate-400">{timeFor(notification.createdAt)}</span></div><p className="mt-2 text-[10px] text-slate-400">{categoryFor(notification.type)}{notification.request?.requestCode ? ` / ${notification.request.requestCode}` : ''}</p></div><div className="flex shrink-0 gap-1"><button type="button" onClick={() => void readNotification(notification)} disabled={notification.read || busyId === notification._id} aria-label={notification.read ? 'Already read' : 'Mark as read'} title={notification.read ? 'Already read' : 'Mark as read'} className="rounded border border-slate-200 p-2 text-slate-500 hover:bg-white disabled:opacity-40"><Check className="h-3.5 w-3.5" /></button><button type="button" onClick={() => void archive(notification)} disabled={busyId === notification._id} aria-label="Archive notification" title="Archive notification" className="rounded border border-slate-200 p-2 text-slate-500 hover:bg-white disabled:opacity-40"><Archive className="h-3.5 w-3.5" /></button></div></article>; }) : <p className="px-4 py-12 text-center text-xs text-slate-500">No notifications match the selected filters.</p>}</div><div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>Page {Math.min(page, totalPages)} of {totalPages} · {pagination.total || 0} total</span><div className="flex gap-2"><button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || loading} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1.5 font-bold disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" />Previous</button><button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages || loading} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1.5 font-bold disabled:opacity-40">Next<ChevronRight className="h-3.5 w-3.5" /></button></div></div></section></div>;
}
