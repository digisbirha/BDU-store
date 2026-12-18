import { useCallback, useEffect, useRef, useState } from 'react';
import { Mail, RefreshCw, Send, Trash2, Users } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_PERMISSIONS } from '../../../../shared/rolePermissions.js';

const pageSize = 25;

export default function NewsletterManagementView() {
  const { user } = useAuth();
  const requestId = useRef(0);
  const [subscribers, setSubscribers] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalSubscribers, setTotalSubscribers] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [removingId, setRemovingId] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const allowedPermissions = ROLE_PERMISSIONS[user?.role] || [];
  const effectivePermissions = Array.isArray(user?.permissions)
    ? user.permissions.filter((permission) => allowedPermissions.includes(permission))
    : allowedPermissions;
  const canManageNewsletter = user?.role === 'admin' && effectivePermissions.includes('user.manage');

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const loadSubscribers = useCallback(async (requestedPage = page) => {
    const activeRequestId = ++requestId.current;
    setRefreshing(true);
    try {
      const response = await api.get('/newsletter', { params: { page: requestedPage, limit: pageSize, search: debouncedSearch || undefined } });
      if (activeRequestId !== requestId.current) return;
      const data = response.data.data;
      const lastPage = Math.max(data.totalPages || 0, 1);
      if (requestedPage > lastPage) {
        setPage(lastPage);
        return;
      }
      setSubscribers(data.subscribers);
      setTotal(data.total);
      setTotalSubscribers(data.totalSubscribers ?? data.total);
      setTotalPages(data.totalPages);
    } catch (error) {
      if (activeRequestId === requestId.current) setFeedback({ type: 'error', text: error.response?.data?.message || 'Subscribers could not be loaded.' });
    } finally {
      if (activeRequestId === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadSubscribers(page); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSubscribers, page]);

  const removeSubscriber = async (subscriber) => {
    if (!window.confirm(`Remove ${subscriber.email} from the newsletter list?`)) return;
    setRemovingId(subscriber._id);
    setFeedback(null);
    try {
      if (!canManageNewsletter) throw new Error('Your account does not have permission to manage newsletter subscribers.');
      const response = await api.delete(`/newsletter/${subscriber._id}`);
      setFeedback({ type: 'success', text: response.data.message });
      await loadSubscribers(page);
    } catch (error) {
      setFeedback({ type: 'error', text: error.response?.data?.message || 'The subscriber could not be removed.' });
    } finally {
      setRemovingId('');
    }
  };

  const sendCampaign = async (event) => {
    event.preventDefault();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();
    if (!trimmedSubject || !trimmedMessage) {
      setFeedback({ type: 'error', text: 'Enter a subject and message before sending.' });
      return;
    }
    if (!canManageNewsletter) {
      setFeedback({ type: 'error', text: 'Your account does not have permission to send newsletter campaigns.' });
      return;
    }
    if (!window.confirm(`Send this newsletter to all ${totalSubscribers} subscribers, including addresses hidden by the current search?`)) return;

    setSending(true);
    setFeedback(null);
    try {
      const response = await api.post('/newsletter/send', { subject: trimmedSubject, message: trimmedMessage });
      setFeedback({
        type: response.data.success ? 'success' : response.data.data?.sent ? 'warning' : 'error',
        text: response.data.message,
      });
      if (response.data.success) {
        setSubject('');
        setMessage('');
      }
    } catch (error) {
      setFeedback({ type: 'error', text: error.response?.data?.message || 'Newsletter delivery could not be completed.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-5 sm:p-7">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#082d52] via-[#0b4f8a] to-[#1689c7] p-6 text-white shadow-xl shadow-blue-950/15 sm:p-8">
        <div className="absolute -right-10 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-100">
              <Mail className="h-3.5 w-3.5" /> Community updates
            </span>
            <h2 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl">Newsletter center</h2>
            <p className="mt-2 text-sm leading-6 text-blue-100">
              Manage subscriber sign-ups and send important BDU Smart Store news, events, and announcements.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
            <Users className="h-5 w-5 text-blue-100" />
            <div>
              <p className="text-2xl font-black tabular-nums">{totalSubscribers}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-100">Subscribers</p>
            </div>
          </div>
        </div>
      </section>

      <div className={`flex flex-wrap items-center gap-2 rounded-xl border px-4 py-3 text-xs ${canManageNewsletter ? 'border-blue-100 bg-blue-50/70' : 'border-amber-200 bg-amber-50'}`}>
        <span className="font-bold text-slate-700">Active role: {user?.role === 'admin' ? 'Administrator' : user?.role || 'Unknown'}</span>
        <span className="text-slate-400" aria-hidden="true">·</span>
        <span className={`font-semibold ${canManageNewsletter ? 'text-blue-800' : 'text-amber-800'}`}>{canManageNewsletter ? 'user.manage enabled' : 'user.manage permission required'}</span>
      </div>

      {feedback && (
        <p role={feedback.type === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
          feedback.type === 'success'
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
            : feedback.type === 'warning'
              ? 'border-amber-200 bg-amber-50 text-amber-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
        }`}>
          {feedback.text}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#0b4f8a]">Newsletter delivery</p>
            <h3 className="mt-2 text-lg font-black text-slate-900">Compose an update</h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">The message is sent as plain text to protect subscriber privacy.</p>
          </div>
          <form onSubmit={sendCampaign} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-slate-700">Subject</span>
              <input
                type="text"
                required
                maxLength={160}
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Campus store update"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-slate-700">Message</span>
              <textarea
                required
                rows={7}
                maxLength={10000}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Share news, events, and opportunities with your subscribers..."
                className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
              />
              <span className="mt-1 block text-right text-[10px] text-slate-400">{message.length}/10,000</span>
            </label>
            <button
              type="submit"
              disabled={sending || loading || totalSubscribers === 0 || !canManageNewsletter}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#003366] px-4 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-[#0b4f8a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {sending ? 'Sending newsletter...' : `Send to all ${totalSubscribers} subscriber${totalSubscribers === 1 ? '' : 's'}`}
            </button>
            {totalSubscribers === 0 && !loading && <p className="text-center text-xs text-slate-500">There are no subscribers to receive a campaign yet.</p>}
          </form>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#0b4f8a]">Audience</p>
              <h3 className="mt-1 text-lg font-black text-slate-900">Subscribers</h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input type="search" value={searchQuery} onChange={(event) => { setSearchQuery(event.target.value); setPage(1); }} placeholder="Search email" aria-label="Search subscribers by email" className="h-10 w-48 rounded-lg border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </label>
              <button
                type="button"
                onClick={() => void loadSubscribers(page)}
                disabled={refreshing}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 sm:px-6">Email address</th>
                  <th className="px-5 py-3">Subscribed</th>
                  <th className="px-5 py-3 text-right sm:px-6">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan="3" className="px-6 py-12 text-center text-sm text-slate-500">Loading subscribers...</td></tr>
                ) : subscribers.length ? subscribers.map((subscriber) => (
                  <tr key={subscriber._id} className="transition hover:bg-blue-50/40">
                    <td className="px-5 py-4 font-semibold text-slate-800 sm:px-6">{subscriber.email}</td>
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">{new Date(subscriber.createdAt).toLocaleDateString()}</td>
                    <td className="px-5 py-4 text-right sm:px-6">
                      <button
                        type="button"
                        onClick={() => void removeSubscriber(subscriber)}
                        disabled={!canManageNewsletter || removingId === subscriber._id}
                        aria-label={`Remove ${subscriber.email}`}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> {removingId === subscriber._id ? 'Removing...' : 'Remove'}
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan="3" className="px-6 py-12 text-center text-sm text-slate-500">No subscribers have joined yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:px-6">
            <p className="text-xs text-slate-500">Showing {subscribers.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, total)} of {total} matches · Page {page} of {Math.max(totalPages, 1)}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || loading} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-40">Previous</button>
              <button type="button" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={page >= totalPages || loading} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-40">Next</button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
