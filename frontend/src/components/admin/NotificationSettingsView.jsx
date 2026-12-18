import { Bell, Check, Clock3, LoaderCircle, Mail, MessageSquare, Phone, RefreshCw, Save, Send, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import settingsService from '../../services/settingsService';
import supportService from '../../services/supportService';
import { normalizeEthiopianPhone, validateEthiopianPhone } from '../../../../shared/ethiopianPhone.js';

const initialNotifications = {
  enabled: true,
  channel: "In-App",
  email: true,
  emailAddress: "store.admin@bdu.edu.et",
  inApp: true,
  unreadCount: "Yes",
  sms: false,
  phone: "",
  sound: true,
  browser: true,
  persistent: false,
  autoRead: true,
  autoReadAfter: "After 5 seconds",
  digest: true,
  digestTime: "Daily at 08:00 AM",
  doNotDisturb: false,
};

function Toggle({ value, onChange, label }) {
  return <button type="button" aria-label={`Toggle ${label}`} aria-pressed={value} onClick={onChange} className={`relative h-5 w-10 shrink-0 rounded-full ${value ? "bg-blue-600" : "bg-slate-300"}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${value ? "left-5" : "left-0.5"}`} /></button>;
}

function ChannelCard({ icon: Icon, tone, title, description, children, enabled, onToggle }) {
  return <div className="rounded-lg border border-slate-200 p-3"><div className="flex items-start justify-between gap-2"><div className="flex items-center gap-3"><span className={`flex h-9 w-9 items-center justify-center rounded-md ${tone}`}><Icon className="h-4 w-4" /></span><span><b className="block text-xs text-slate-800">{title}</b><small className="text-[10px] text-slate-500">{description}</small></span></div><Toggle value={enabled} onChange={onToggle} label={title} /></div><div className="mt-4">{children}</div></div>;
}

export default function NotificationSettingsView() {
  const [settings, setSettings] = useState(initialNotifications);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [smsTestLoading, setSmsTestLoading] = useState(false);
  const [smsTestResult, setSmsTestResult] = useState(null);
  useEffect(() => { settingsService.get('notifications').then(({ data }) => setSettings((current) => ({ ...current, ...data.data }))).catch(() => setError('Unable to load saved notification settings.')); }, []);
  const update = (key) => (event) => { setSaved(false); setSettings((current) => ({ ...current, [key]: event.target.value })); };
  const toggle = (key) => () => { setSaved(false); setSettings((current) => ({ ...current, [key]: !current[key] })); };
  const saveSettings = async () => {
    const phoneError = validateEthiopianPhone(settings.phone);
    if (phoneError) {
      setError(phoneError);
      setSaved(false);
      return;
    }
    const nextSettings = { ...settings, phone: normalizeEthiopianPhone(settings.phone) };
    try {
      await settingsService.update('notifications', nextSettings);
      setSettings(nextSettings);
      setSaved(true);
      setError('');
    } catch {
      setError('Notification settings could not be saved.');
    }
  };
  const sendTestSms = async () => {
    setSmsTestLoading(true);
    setSmsTestResult(null);
    try {
      const { data } = await supportService.testAfroMessageSms();
      setSmsTestResult(data);
    } catch (testError) {
      setSmsTestResult(testError.response?.data || {
        success: false,
        message: testError.userMessage || 'The test SMS could not be sent.',
      });
    } finally {
      setSmsTestLoading(false);
    }
  };
  const selectClass = "h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-[10px] text-slate-700 outline-none focus:border-blue-500";

  return <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-7">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-base font-extrabold text-slate-800">General Notification Settings</h2><p className="mt-1 text-xs text-slate-500">Manage global notification preferences.</p></div>{saved && <span className="flex items-center gap-1 text-xs font-bold text-emerald-600"><Check className="h-4 w-4" />Saved</span>}</div>
    <div className="grid gap-5 border-b border-slate-200 pb-5 lg:grid-cols-2"><div><span className="block text-[11px] font-bold text-slate-700">Enable Notifications</span><div className="mt-2 flex items-center gap-3"><Toggle value={settings.enabled} onChange={toggle("enabled")} label="Enable Notifications" /><small className="text-[10px] text-slate-500">Enable or disable all system notifications.</small></div></div><label className="block text-[11px] font-bold text-slate-700">Default Notification Channel<select value={settings.channel} onChange={update("channel")} className={`${selectClass} mt-1.5`}><option>In-App</option><option>Email</option><option>SMS</option></select><small className="mt-1 block text-[10px] font-normal text-slate-500">Select the default channel for notifications.</small></label></div>
    <div className="border-b border-slate-200 py-5"><h3 className="text-xs font-extrabold text-slate-800">Notification Channels</h3><p className="mt-1 text-[10px] text-slate-500">Choose the channels to use for different types of notifications.</p><div className="mt-4 grid gap-3 xl:grid-cols-3">
      <ChannelCard icon={Mail} tone="bg-blue-50 text-blue-600" title="Email" description="Send notifications via email." enabled={settings.email} onToggle={toggle("email")}><label className="block text-[10px] font-bold text-slate-700">Recipient Email<input value={settings.emailAddress} onChange={update("emailAddress")} className={`${selectClass} mt-1`} /></label><small className="mt-1 block text-[9px] text-slate-500">Primary email for system notifications.</small></ChannelCard>
      <ChannelCard icon={MessageSquare} tone="bg-emerald-50 text-emerald-600" title="In-App" description="Show notifications in the system." enabled={settings.inApp} onToggle={toggle("inApp")}><label className="block text-[10px] font-bold text-slate-700">Show Unread Count<select value={settings.unreadCount} onChange={update("unreadCount")} className={`${selectClass} mt-1`}><option>Yes</option><option>No</option></select></label><small className="mt-1 block text-[9px] text-slate-500">Display unread count badge in header.</small></ChannelCard>
      <ChannelCard icon={Phone} tone="bg-amber-50 text-amber-600" title="SMS" description="Send notifications via SMS." enabled={settings.sms} onToggle={toggle("sms")}>
        <label className="block text-[10px] font-bold text-slate-700">Default Phone Number<input type="tel" value={settings.phone} onChange={update("phone")} placeholder="+251912345678 or 0912345678" className={`${selectClass} mt-1`} /></label>
        <small className="mt-1 block text-[9px] text-slate-500">Primary phone number for system notifications.</small>
        <button type="button" onClick={sendTestSms} disabled={smsTestLoading} className="mt-3 inline-flex items-center gap-2 rounded-md bg-emerald-700 px-3 py-2 text-[10px] font-bold text-white hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60">
          {smsTestLoading ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          {smsTestLoading ? 'Sending...' : 'Send Test SMS'}
        </button>
        <small className="mt-1 block text-[9px] text-slate-500">Sends a real test message to the server-configured AfroMessage recipient.</small>
        {smsTestResult && <div role="status" className={`mt-3 rounded-md border p-2 text-[10px] ${smsTestResult.success ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}>
          <p className="font-bold">{smsTestResult.message}</p>
          {smsTestResult.recipient && <p className="mt-1">Recipient: {smsTestResult.recipient}</p>}
          {smsTestResult.providerStatus && <p>AfroMessage HTTP status: {smsTestResult.providerStatus}</p>}
          {Object.prototype.hasOwnProperty.call(smsTestResult, 'providerResponse') && <pre className="mt-2 max-h-40 overflow-auto rounded bg-white/70 p-2 text-[9px] text-slate-700">{JSON.stringify(smsTestResult.providerResponse, null, 2)}</pre>}
        </div>}
      </ChannelCard>
    </div></div>
    <div className="pt-5"><h3 className="text-xs font-extrabold text-slate-800">Notification Preferences</h3><p className="mt-1 text-[10px] text-slate-500">Configure how notifications behave in the system.</p><div className="mt-3 grid gap-x-8 gap-y-2 lg:grid-cols-2">
      {[['sound', 'Sound Alert', 'Play a sound when new notifications arrive.', Zap], ['browser', 'Browser Notification', 'Show browser push notifications.', Bell], ['persistent', 'Persistent Notifications', 'Keep notifications until manually dismissed.', Bell], ['autoRead', 'Auto Mark as Read', 'Automatically mark notifications as read after viewing.', Check], ['digest', 'Email Digest', 'Send a daily summary email for all notifications.', Mail], ['doNotDisturb', 'Do Not Disturb', 'Pause non-urgent notifications during quiet hours.', Clock3]].map(([key, label, description, Icon]) => <div key={key} className="flex items-center justify-between border-b border-slate-100 py-2"><span className="flex items-center gap-2"><Icon className="h-3.5 w-3.5 text-blue-600" /><span><b className="block text-[10px] text-slate-700">{label}</b><small className="block text-[9px] text-slate-500">{description}</small></span></span><Toggle value={settings[key]} onChange={toggle(key)} label={label} /></div>)}
    </div><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-[10px] font-bold text-slate-700">Auto Mark as Read<select value={settings.autoReadAfter} onChange={update("autoReadAfter")} className={`${selectClass} mt-1`}><option>After 5 seconds</option><option>After 10 seconds</option><option>Never</option></select></label><label className="text-[10px] font-bold text-slate-700">Email Digest<select value={settings.digestTime} onChange={update("digestTime")} className={`${selectClass} mt-1`}><option>Daily at 08:00 AM</option><option>Weekly on Monday</option><option>Off</option></select></label></div></div>
    <div className="mt-5 flex items-center gap-2 rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-[10px] font-semibold text-blue-600"><Bell className="h-4 w-4 shrink-0" />Critical alerts, such as low stock and system errors, will always be sent.</div>{error && <p className="mt-3 text-xs font-bold text-rose-600">{error}</p>}<div className="mt-5 flex justify-end gap-3"><button type="button" onClick={() => { setSettings(initialNotifications); setSaved(false); }} className="flex items-center gap-2 rounded-md border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"><RefreshCw className="h-3.5 w-3.5" />Reset to Default</button><button type="button" onClick={saveSettings} className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"><Save className="h-4 w-4" />Save Changes</button></div>
  </div>;
}