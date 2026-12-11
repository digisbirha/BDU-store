import { createElement, useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Bell, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, FileBarChart, Filter, Package, Search, Settings2, ShieldAlert, UserPlus } from 'lucide-react';
import notificationService from '../../services/notificationService';

const PAGE_SIZE = 10;
const importantTypes = ['low_stock', 'asset_lost', 'request_rejected'];
const iconFor = (type) => {
  const Icon = type?.includes('stock') ? AlertTriangle : type?.includes('reject') || type?.includes('lost') ? ShieldAlert : type?.includes('request') ? ClipboardList : type?.includes('transaction') ? Package : type?.includes('document') ? FileBarChart : type?.includes('account') ? UserPlus : CheckCircle2;
  return createElement(Icon, { className: 'h-5 w-5' });
};
const categoryFor = (type) => type?.includes('stock') ? 'Stock & Inventory' : type?.includes('account') ? 'User Activities' : type?.includes('request') || type?.includes('asset') ? 'Requests' : 'System';
const formatDate = (value) => value ? new Date(value).toLocaleString() : '-';

function NotificationRow({ notification, onRead }) {
  const icon = iconFor(notification.type);
  const category = categoryFor(notification.type);
  return <button type="button" onClick={onRead} className={`group flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3.5 text-left transition hover:bg-blue-50/60 ${notification.read ? 'bg-white' : 'bg-blue-50/20'}`}><span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${notification.read ? 'bg-slate-300' : 'bg-[#1689c7] shadow-[0_0_0_3px_rgba(22,137,199,0.12)]'}`} /><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${category === 'Requests' ? 'bg-blue-50 text-[#1689c7]' : category === 'System' ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-600'}`}>{icon}</span><span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className={`text-xs ${notification.read ? 'font-semibold text-slate-700' : 'font-extrabold text-slate-950'}`}>{notification.title}</span>{importantTypes.includes(notification.type) && <em className="rounded-md bg-rose-500 px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wide not-italic text-white">Priority</em>}<span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-500">{category}</span></span><span className="mt-1.5 block whitespace-normal text-[11px] leading-5 text-slate-500">{notification.message}</span></span><span className="shrink-0 pt-1 text-[10px] font-medium text-slate-400 group-hover:text-blue-600">{formatDate(notification.createdAt)}</span></button>;
}

export default function NotificationsView() {
  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeTab, setActiveTab] = useState('All Notifications');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [showFilter, setShowFilter] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const importantMode = activeTab === 'Important';
      const response = await notificationService.list({ search: query || undefined, read: activeTab === 'Unread' ? false : undefined, page: importantMode ? 1 : page, limit: importantMode ? 100 : PAGE_SIZE });
      const payload = response.data || {};
      const records = Array.isArray(payload.data) ? payload.data : [];
      const importantRecords = records.filter((notification) => importantTypes.includes(notification.type));
      setNotifications(importantMode ? importantRecords.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : records);
      setPagination(importantMode ? { page, pages: Math.max(1, Math.ceil(importantRecords.length / PAGE_SIZE)), total: importantRecords.length } : payload.pagination || { page, pages: 1, total: records.length });
      const countResponse = await notificationService.unreadCount();
      setUnreadCount(countResponse.data?.data?.count || 0);
    } catch (loadError) {
      setNotifications([]);
      setError(loadError.response?.data?.message || 'Notifications could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, query]);

  useEffect(() => { const timer = window.setTimeout(() => { void loadNotifications(); }, 0); return () => window.clearTimeout(timer); }, [loadNotifications]);
  const importantCount = notifications.filter((notification) => importantTypes.includes(notification.type)).length;
  const pageCount = Math.max(1, pagination.pages || 1);
  const selectTab = (tab) => { setActiveTab(tab); setPage(1); };
  const markRead = async (notification) => { try { await notificationService.markRead(notification._id); await loadNotifications(); } catch (readError) { setError(readError.response?.data?.message || 'Notification could not be marked as read.'); } };
  const markAllRead = async () => { try { await notificationService.markAllRead(); await loadNotifications(); } catch (readError) { setError(readError.response?.data?.message || 'Notifications could not be marked as read.'); } };
  const tabs = [['All Notifications', activeTab === 'All Notifications' ? pagination.total : pagination.total], ['Unread', unreadCount], ['Important', importantCount]];

  return <div className="min-h-[calc(100vh-72px)] bg-[#f7faff] p-4 sm:p-5 lg:p-7"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold text-slate-400"><span>Dashboard</span><span>›</span><span className="text-blue-600">Notifications</span></div><h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Admin Notifications</h1><p className="mt-1 text-xs text-slate-500">Stay updated with important smart store alerts and workflow activity.</p></div><span className="flex items-center gap-1 text-[10px] font-bold text-blue-600"><Bell className="h-4 w-4" />{unreadCount} unread</span></div><section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-4 pt-3"><div className="flex gap-5">{tabs.map(([tab, count]) => <button type="button" key={tab} onClick={() => selectTab(tab)} className={`border-b-2 pb-3 text-[10px] font-bold ${activeTab === tab ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>{tab}<span className="ml-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[8px]">{count}</span></button>)}</div><div className="ml-auto flex items-center gap-2 pb-2"><button type="button" onClick={() => void markAllRead()} className="rounded-md border border-blue-300 px-3 py-2 text-[9px] font-bold text-blue-700 hover:bg-blue-50">Mark all as read</button><button type="button" onClick={() => setShowFilter((value) => !value)} aria-label="Toggle notification filter" className={`rounded-md border p-2 ${showFilter ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-500'}`}><Filter className="h-3.5 w-3.5" /></button></div></div><div className="border-b border-slate-100 p-3"><label className="relative block"><Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search notifications..." className="h-8 w-full rounded-md border border-slate-200 pl-9 pr-3 text-[10px] outline-none focus:border-blue-500" /></label></div>{showFilter && <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2 text-[9px] text-slate-600"><Settings2 className="h-3.5 w-3.5" />Showing live workflow and system alerts.</div>}{error && <div role="alert" className="m-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] font-semibold text-rose-700">{error}</div>}<div>{loading ? <p className="p-10 text-center text-[10px] text-slate-500">Loading notifications...</p> : notifications.length ? notifications.map((notification) => <NotificationRow key={notification._id} notification={notification} onRead={() => void markRead(notification)} />) : <p className="p-10 text-center text-[10px] text-slate-500">No notifications match the current filters.</p>}</div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>Showing {notifications.length ? (page - 1) * PAGE_SIZE + 1 : 0}-{Math.min(page * PAGE_SIZE, pagination.total)} of {pagination.total} notifications</span><div className="flex items-center gap-2"><button type="button" aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded border border-slate-200 p-1.5 disabled:opacity-40"><ChevronLeft className="h-3 w-3" /></button><span className="font-bold">Page {page} of {pageCount}</span><button type="button" aria-label="Next page" disabled={page >= pageCount || loading} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="rounded border border-slate-200 p-1.5 disabled:opacity-40"><ChevronRight className="h-3 w-3" /></button></div></div></section></div>;
}
