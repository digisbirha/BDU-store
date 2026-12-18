import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock3,
  FileJson2,
  LoaderCircle,
  MessageSquareText,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import EmailAlertSection from './components/EmailAlertSection.jsx';
import TelegramAlertSection from './components/TelegramAlertSection.jsx';

const INITIAL_PHONE = '+251960886793';
const INITIAL_MESSAGE = 'BDU Smart Store test SMS: AfroMessage integration is working.';
const PHONE_PATTERN = /^(?:\+251|0)[79]\d{8}$/;

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown time' : date.toLocaleString();
};

const readJson = async (response) => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
};

function App() {
  const to = INITIAL_PHONE;
  const [message, setMessage] = useState(INITIAL_MESSAGE);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState('');

  const loadLogs = useCallback(async ({ showLoading = false } = {}) => {
    if (showLoading) setLogsLoading(true);
    try {
      const response = await fetch('/api/sms/logs');
      const data = await readJson(response);
      if (!response.ok) throw new Error(data?.error || `Could not load SMS logs (HTTP ${response.status}).`);
      if (!Array.isArray(data?.logs)) throw new Error('The server returned an invalid SMS log response.');
      setLogs(data.logs);
      setLogsError('');
    } catch (error) {
      setLogsError(error.message || 'Could not load SMS logs.');
    } finally {
      if (showLoading) setLogsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs({ showLoading: true });
    const timer = window.setInterval(() => void loadLogs(), 15000);
    return () => window.clearInterval(timer);
  }, [loadLogs]);

  const sendSms = async (event) => {
    event.preventDefault();
    const recipient = to.trim();
    const trimmedMessage = message.trim();
    if (!PHONE_PATTERN.test(recipient)) {
      setSendResult({ success: false, data: { acknowledge: 'error', error: 'Enter a valid Ethiopian mobile number, such as +251960886793.' } });
      return;
    }
    if (!trimmedMessage || trimmedMessage.length > 1000) {
      setSendResult({ success: false, data: { acknowledge: 'error', error: 'Message must contain 1 to 1000 characters.' } });
      return;
    }

    setSending(true);
    setSendResult(null);
    try {
      const response = await fetch('/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ to: recipient, message: trimmedMessage }),
      });
      const data = await readJson(response);
      const success = response.ok && data?.acknowledge === 'success';
      setSendResult({ success, status: response.status, data });
      void loadLogs();
    } catch (error) {
      setSendResult({
        success: false,
        data: { error: error.message || 'Could not connect to the SMS server.' },
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100">
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-40 top-1/3 h-[30rem] w-[30rem] rounded-full bg-indigo-500/10 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10 text-cyan-200 shadow-lg shadow-cyan-950/30">
              <MessageSquareText className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-300">BDU Smart Store</p>
              <h1 className="mt-1 text-xl font-black tracking-tight text-white sm:text-2xl">Messaging delivery console</h1>
            </div>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-2 text-xs font-semibold text-emerald-200">
            <ShieldCheck className="h-4 w-4" />
            Server-side token protection
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-2xl shadow-black/20 backdrop-blur sm:p-7">
            <div className="mb-6">
              <div className="mb-2 flex items-center gap-2 text-sm font-bold text-cyan-200">
                <Send className="h-4 w-4" />
                Compose a test message
              </div>
              <p className="text-sm leading-6 text-slate-400">The browser sends the message to your Express server. Your AfroMessage token is never sent to the client.</p>
            </div>

            <form onSubmit={sendSms} className="space-y-5">
              <label className="block">
                <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-300">
                  <Phone className="h-3.5 w-3.5 text-cyan-300" />
                  Recipient phone
                </span>
                <input
                  type="tel"
                  autoComplete="tel"
                  value={to}
                  readOnly
                  placeholder="+251960886793"
                  required
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-400/10"
                />
                <span className="mt-1 block text-[11px] text-slate-500">Test messages are restricted to the server-configured DEFAULT_PHONE.</span>
              </label>

              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-300">Message</span>
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  rows={5}
                  maxLength={1000}
                  required
                  placeholder="Write the SMS message..."
                  className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-400/10"
                />
                <span className="mt-1 block text-right text-[11px] text-slate-500">{message.length}/1000</span>
              </label>

              <button
                type="submit"
                disabled={sending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-950/30 transition hover:bg-cyan-300 disabled:cursor-wait disabled:opacity-60"
              >
                {sending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {sending ? 'Sending SMS…' : 'Send Test SMS'}
              </button>
            </form>

            <div className="mt-7 border-t border-slate-800 pt-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-300">
                  <FileJson2 className="h-4 w-4 text-cyan-300" />
                  Raw JSON response
                </div>
                {sendResult?.status && <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[10px] font-bold text-slate-300">HTTP {sendResult.status}</span>}
              </div>
              {sendResult ? (
                <div className={`overflow-hidden rounded-xl border ${sendResult.success ? 'border-emerald-400/20' : 'border-rose-400/20'}`}>
                  <div className={`flex items-center gap-2 px-3 py-2 text-xs font-bold ${sendResult.success ? 'bg-emerald-400/10 text-emerald-200' : 'bg-rose-400/10 text-rose-200'}`}>
                    {sendResult.success ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                    {sendResult.success ? 'AfroMessage acknowledged the SMS' : 'SMS request failed'}
                  </div>
                  <pre className="max-h-64 overflow-auto bg-slate-950 p-4 text-xs leading-5 text-slate-300">{JSON.stringify(sendResult.data, null, 2)}</pre>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/50 px-4 py-6 text-center text-xs text-slate-500">The provider response will appear here after sending.</div>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-2xl shadow-black/20 backdrop-blur sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Activity className="h-4 w-4 text-cyan-300" />
                  Recent SMS logs
                </div>
                <p className="mt-1 text-xs text-slate-500">Latest 20 records from MongoDB · auto-refreshes every 15 seconds</p>
              </div>
              <button type="button" onClick={() => void loadLogs({ showLoading: true })} disabled={logsLoading} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-200 disabled:opacity-50">
                <RefreshCw className={`h-3.5 w-3.5 ${logsLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {logsError && <p role="alert" className="mb-4 rounded-lg border border-rose-400/20 bg-rose-400/5 px-3 py-2 text-xs text-rose-200">{logsError}</p>}
            {logsLoading && logs.length === 0 ? (
              <div className="flex min-h-40 items-center justify-center gap-2 text-xs text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" />Loading logs…</div>
            ) : logs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 px-4 py-10 text-center text-xs text-slate-500">No SMS messages have been logged yet.</div>
            ) : (
              <div className="space-y-3">
                {logs.map((log) => (
                  <article key={log._id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-200">{log.to}</span>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase ${log.status === 'sent' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-rose-400/10 text-rose-300'}`}>{log.status}</span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-5 text-slate-400">{log.message}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
                      <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{formatDate(log.createdAt)}</span>
                      {log.providerStatus !== null && log.providerStatus !== undefined && <span>Provider status: {String(log.providerStatus)}</span>}
                      {log.messageId && <span>Message ID: {log.messageId}</span>}
                    </div>
                    {log.error && <p className="mt-2 text-[11px] text-rose-300">{log.error}</p>}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
        <EmailAlertSection />
        <TelegramAlertSection />
        <footer className="mt-6 text-center text-[11px] text-slate-600">AfroMessage tokens, Gmail App Passwords, and Telegram bot tokens stay on the server. Never place provider credentials in VITE_ variables.</footer>
      </div>
    </main>
  );
}

export default App;
