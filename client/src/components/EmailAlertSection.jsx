import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  FileJson2,
  LoaderCircle,
  Mail,
  RefreshCw,
  Send,
  XCircle,
} from 'lucide-react';

const DEFAULT_EMAIL = 'birhandigis29@gmail.com';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INITIAL_SUBJECT = 'BDU Smart Store test email';
const INITIAL_TEXT = 'This is a test email from the BDU Smart Store Email Alert feature.';

const readJson = async (response) => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
};

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown time' : date.toLocaleString();
};

export default function EmailAlertSection() {
  const [subject, setSubject] = useState(INITIAL_SUBJECT);
  const [text, setText] = useState(INITIAL_TEXT);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState('');

  const loadLogs = useCallback(async ({ showLoading = false } = {}) => {
    if (showLoading) setLogsLoading(true);
    try {
      const response = await fetch('/api/email/logs');
      const data = await readJson(response);
      if (!response.ok) throw new Error(data?.error || `Could not load email logs (HTTP ${response.status}).`);
      if (!Array.isArray(data?.logs)) throw new Error('The server returned an invalid email log response.');
      setLogs(data.logs);
      setLogsError('');
    } catch (error) {
      setLogsError(error.message || 'Could not load email logs.');
    } finally {
      if (showLoading) setLogsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs({ showLoading: true });
    const timer = window.setInterval(() => void loadLogs(), 15000);
    return () => window.clearInterval(timer);
  }, [loadLogs]);

  const sendEmail = async (event) => {
    event.preventDefault();
    const trimmedSubject = subject.trim();
    const trimmedText = text.trim();
    if (!EMAIL_PATTERN.test(DEFAULT_EMAIL)) {
      setSendResult({ success: false, data: { success: false, error: 'The configured recipient email is invalid.' } });
      return;
    }
    if (!trimmedSubject || trimmedSubject.length > 200 || /[\r\n]/.test(trimmedSubject)) {
      setSendResult({ success: false, data: { success: false, error: 'Subject must contain 1 to 200 characters and no line breaks.' } });
      return;
    }
    if (!trimmedText || trimmedText.length > 5000) {
      setSendResult({ success: false, data: { success: false, error: 'Message must contain 1 to 5000 characters.' } });
      return;
    }

    setSending(true);
    setSendResult(null);
    try {
      const response = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ to: DEFAULT_EMAIL, subject: trimmedSubject, text: trimmedText }),
      });
      const data = await readJson(response);
      setSendResult({ success: response.ok && data?.success === true, status: response.status, data });
      void loadLogs();
    } catch (error) {
      setSendResult({
        success: false,
        data: { success: false, error: error.message || 'Could not connect to the email server.' },
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mt-6 rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-2xl shadow-black/20 backdrop-blur sm:p-7">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-violet-200">
            <Mail className="h-4 w-4" />
            Email Alert
          </div>
          <p className="mt-1 text-sm leading-6 text-slate-400">Gmail SMTP sends from the server. Your App Password is never exposed to the browser.</p>
        </div>
        <span className="rounded-full border border-violet-300/20 bg-violet-300/5 px-3 py-1.5 text-[11px] font-semibold text-violet-200">Gmail · SMTP TLS</span>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div>
          <form onSubmit={sendEmail} className="space-y-4">
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-300">To Email</span>
              <input
                type="email"
                autoComplete="email"
                value={DEFAULT_EMAIL}
                readOnly
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-400/10"
              />
              <span className="mt-1 block text-[11px] text-slate-500">Test email is restricted to the server-configured DEFAULT_EMAIL.</span>
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-300">Subject</span>
              <input
                type="text"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                maxLength={200}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-400/10"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-300">Message</span>
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={5}
                maxLength={5000}
                required
                className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm leading-6 text-white outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-400/10"
              />
              <span className="mt-1 block text-right text-[11px] text-slate-500">{text.length}/5000</span>
            </label>

            <button type="submit" disabled={sending} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-400 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-violet-950/30 transition hover:bg-violet-300 disabled:cursor-wait disabled:opacity-60">
              {sending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {sending ? 'Sending email…' : 'Send Test Email'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-800 pt-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-300">
                <FileJson2 className="h-4 w-4 text-violet-300" />
                Raw JSON response
              </div>
              {sendResult?.status && <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[10px] font-bold text-slate-300">HTTP {sendResult.status}</span>}
            </div>
            {sendResult ? (
              <div className={`overflow-hidden rounded-xl border ${sendResult.success ? 'border-emerald-400/20' : 'border-rose-400/20'}`}>
                <div className={`flex items-center gap-2 px-3 py-2 text-xs font-bold ${sendResult.success ? 'bg-emerald-400/10 text-emerald-200' : 'bg-rose-400/10 text-rose-200'}`}>
                  {sendResult.success ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  {sendResult.success ? 'Email accepted by Gmail SMTP' : 'Email request failed'}
                </div>
                <pre className="max-h-64 overflow-auto bg-slate-950 p-4 text-xs leading-5 text-slate-300">{JSON.stringify(sendResult.data, null, 2)}</pre>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/50 px-4 py-6 text-center text-xs text-slate-500">The SMTP response will appear here after sending.</div>
            )}
          </div>
        </div>

        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Mail className="h-4 w-4 text-violet-300" />
                Recent email logs
              </div>
              <p className="mt-1 text-xs text-slate-500">Latest 20 records from MongoDB · auto-refreshes every 15 seconds</p>
            </div>
            <button type="button" onClick={() => void loadLogs({ showLoading: true })} disabled={logsLoading} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-violet-400/40 hover:text-violet-200 disabled:opacity-50">
              <RefreshCw className={`h-3.5 w-3.5 ${logsLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {logsError && <p role="alert" className="mb-4 rounded-lg border border-rose-400/20 bg-rose-400/5 px-3 py-2 text-xs text-rose-200">{logsError}</p>}
          {logsLoading && logs.length === 0 ? (
            <div className="flex min-h-40 items-center justify-center gap-2 text-xs text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" />Loading logs…</div>
          ) : logs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 px-4 py-10 text-center text-xs text-slate-500">No email attempts have been logged yet.</div>
          ) : (
            <div className="space-y-3">
              {logs.map((log) => (
                <article key={log._id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="break-all font-mono text-xs font-bold text-slate-200">{log.to}</span>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase ${log.status === 'sent' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-rose-400/10 text-rose-300'}`}>{log.status}</span>
                  </div>
                  <p className="mt-3 break-words text-xs font-semibold text-slate-300">{log.subject}</p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-slate-400">{log.text}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
                    <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{formatDate(log.createdAt)}</span>
                    {log.messageId && <span className="break-all">Message ID: {log.messageId}</span>}
                  </div>
                  {log.error && <p className="mt-2 break-words text-[11px] text-rose-300">{log.error}</p>}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
