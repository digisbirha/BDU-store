import { useEffect, useMemo, useState } from 'react';
import { Bell, CheckCircle2, ChevronLeft, ChevronRight, FileSpreadsheet, TriangleAlert, X } from 'lucide-react';
import useNotifications from '../../hooks/useNotifications';

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
};

const categoryFor = (type = '') => type.includes('stock') || type.includes('lost') ? 'Alerts' : type.includes('request') || type.includes('asset') ? 'Requests' : 'System';

function Stat({ title, value, subtitle, Icon, tone }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-2"><div><p className={`text-xs font-bold ${tone}`}>{title}</p><p className="mt-2 text-3xl font-extrabold text-slate-900">{value}</p><p className="mt-2 text-[11px] text-slate-600">{subtitle}</p></div><div className={`flex h-12 w-12 items-center justify-center rounded-xl ${tone.replace('text-', 'bg-').replace('600', '100')} ${tone}`}><Icon className="h-6 w-6" /></div></div></div>;
}

export default function StorekeeperNotificationsView({ onCancel }) {
  const { notifications = [], markRead, markAllRead } = useNotifications();
  const [activeTab, setActiveTab] = useState('All');
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState('');
  const pageSize = 10;
  const unread = notifications.filter((item) => !item.read);
  const tabs = ['All', `Unread (${unread.length})`, 'Alerts', 'Requests', 'System'];
  const selectedCategory = activeTab.startsWith('Unread') ? 'Unread' : activeTab;
  const filtered = useMemo(() => notifications.filter((item) => selectedCategory === 'All' || (selectedCategory === 'Unread' ? !item.read : categoryFor(item.type) === selectedCategory)), [notifications, selectedCategory]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const readNotification = async (notification) => {
    try {
      await markRead(notification._id);
      setNotice(`${notification.title} marked as read.`);
    } catch {
      setNotice('Notification could not be marked as read.');
    }
  };

  const readAll = async () => {
    await markAllRead();
    setNotice('All notifications marked as read.');
  };

  return <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-blue-700">Dashboard / Notifications</p><h2 className="mt-1 text-xl font-extrabold text-[#102b50]">Notifications</h2><p className="text-[11px] text-slate-500">View and manage all system notifications and alerts.</p></div><button type="button" onClick={onCancel} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600"><X className="h-4 w-4" />Dashboard</button></div>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat title="All Notifications" value={notifications.length} subtitle="Total notifications" Icon={Bell} tone="text-blue-600" /><Stat title="Unread" value={unread.length} subtitle="New notifications" Icon={CheckCircle2} tone="text-emerald-600" /><Stat title="Alerts" value={notifications.filter((item) => categoryFor(item.type) === 'Alerts').length} subtitle="Require attention" Icon={TriangleAlert} tone="text-amber-600" /><Stat title="Information" value={notifications.filter((item) => categoryFor(item.type) === 'System').length} subtitle="General updates" Icon={FileSpreadsheet} tone="text-purple-600" /></section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><div className="flex flex-wrap gap-4">{tabs.map((tab) => <button type="button" key={tab} onClick={() => { setActiveTab(tab); setPage(1); }} className={`border-b-2 pb-2 text-[10px] font-bold ${activeTab === tab ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500'}`}>{tab}</button>)}</div><button type="button" onClick={readAll} className="rounded-lg border border-blue-200 px-3 py-1.5 text-[10px] font-bold text-blue-700">Mark all as read</button></div><div>{visible.map((notification) => <div key={notification._id} className={`flex items-start gap-3 border-b border-slate-100 p-4 ${notification.read ? 'opacity-60' : ''}`}><span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${notification.type?.includes('stock') ? 'bg-amber-500' : 'bg-blue-500'}`} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><b className="text-[11px]">{notification.title}</b><span className="rounded bg-blue-50 px-2 py-0.5 text-[9px] font-bold text-blue-700">{categoryFor(notification.type)}</span></div><p className="mt-1 text-[10px] text-slate-600">{notification.message}</p></div><span className="whitespace-nowrap text-[9px] text-slate-500">{formatDate(notification.createdAt)}</span>{!notification.read && <button type="button" onClick={() => readNotification(notification)} className="rounded border border-slate-200 px-2 py-1 text-[10px] text-slate-500">Read</button>}</div>)}{!visible.length && <p className="p-8 text-center text-xs text-slate-500">No notifications found.</p>}</div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>Showing {filtered.length ? (safePage - 1) * pageSize + 1 : 0} to {Math.min(safePage * pageSize, filtered.length)} of {filtered.length} notifications</span><div className="flex items-center gap-2"><button type="button" disabled={safePage === 1} onClick={() => setPage((current) => current - 1)} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 disabled:opacity-40"><ChevronLeft className="h-3 w-3" />Previous</button><span>Page {safePage} of {pageCount}</span><button type="button" disabled={safePage === pageCount} onClick={() => setPage((current) => current + 1)} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 disabled:opacity-40">Next<ChevronRight className="h-3 w-3" /></button></div></div></section>{notice && <p role="status" className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700">{notice}</p>}
  </div>;
}
