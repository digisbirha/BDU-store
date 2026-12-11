import { useCallback, useEffect, useState } from "react";
import { Activity, Bell, CalendarDays, Check, CheckCircle2, Code2, Copy, Database, Globe2, HardDrive, Info, Mail, Monitor, RefreshCw, Save, Server, Settings2, Shield, SlidersHorizontal, Store, Upload } from "lucide-react";
import bduLogo from "../../assets/logo.png";
import StoreSettingsView from "./StoreSettingsView";
import NotificationSettingsView from "./NotificationSettingsView";
import InventorySettingsView from "./InventorySettingsView";
import SecuritySettingsView from "./SecuritySettingsView";
import BackupSettingsView from "./BackupSettingsView";
import EmailSettingsView from "./EmailSettingsView";
import settingsService from "../../services/settingsService";
import dashboardService from "../../services/dashboardService";

const systemTabs = [
  ["General Settings", Settings2],
  ["Store Settings", Store],
  ["Inventory Settings", SlidersHorizontal],
  ["Notification Settings", Bell],
  ["Security Settings", Shield],
  ["Backup Settings", Upload],
  ["Email Settings", Mail],
  ["System Info", Info],
];

const initialSettings = {
  systemName: "BDU Smart Store Management System",
  shortName: "BDU Smart Store",
  language: "English",
  dateFormat: "May 11, 2025 (MM/DD/YYYY)",
  timeFormat: "12 Hour (hh:mm AM/PM)",
  currency: "ETB - Ethiopian Birr",
  timezone: "(GMT+03:00) Addis Ababa",
  fiscalMonth: "July",
  footerText: "© 2025 BDU Smart Store Management System. All rights reserved.",
};

function SelectField({ label, value, onChange, options, icon: Icon }) {
  return (
    <label className="block text-[11px] font-bold text-slate-700">
      {label}
      <span className="relative mt-1.5 block">
        {Icon && <Icon className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />}
        <select value={value} onChange={onChange} className={`h-9 w-full appearance-none rounded-md border border-slate-200 bg-white pr-8 text-xs font-normal text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${Icon ? "pl-9" : "pl-3"}`}>
          {options.map((option) => <option key={option}>{option}</option>)}
        </select>
        <span className="pointer-events-none absolute right-3 top-2 text-slate-500">⌄</span>
      </span>
    </label>
  );
}

function TextField({ label, value, onChange }) {
  return <label className="block text-[11px] font-bold text-slate-700">{label}<input value={value} onChange={onChange} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>;
}

const infoRows = {
  application: [
    ["Application Name", "BDU Smart Store Management System"], ["Application Version", "v1.0.0"], ["Release Date", "May 10, 2025"], ["Developed By", "BDU IT Team"], ["Copyright", "© 2025 BDU. All rights reserved."], ["License", "Proprietary"], ["Website", "https://store.bdu.edu.et"], ["Support Email", "it.support@bdu.edu.et"], ["Support Phone", "+251 11 123 4567"], ["System Description", "Smart store and inventory management solution for BDU."],
  ],
  server: [
    ["Runtime", "Node.js"], ["API Framework", "Express.js"], ["Frontend", "React + Vite"], ["UI Framework", "Tailwind CSS"], ["Server IP Address", "localhost"], ["Server Name", "bdu-store-server"], ["Upload Max Filesize", "20M"], ["Memory Limit", "512MB"], ["Execution Time", "300 seconds"],
  ],
  database: [
    ["Database", "MongoDB"], ["Database Host", "localhost"], ["Database Name", "bdu_store_db"], ["Connection Mode", "Mongoose"], ["Database Version", "MongoDB 7.x"], ["Collection Model", "Document-based"],
  ],
};

function InfoTable({ title, Icon, rows }) {
  return <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><h2 className="mb-3 flex items-center gap-2 text-xs font-extrabold text-slate-800"><Icon className="h-4 w-4 text-blue-600" />{title}</h2><div className="divide-y divide-slate-100">{rows.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(105px,0.7fr)_minmax(0,1.3fr)] gap-3 py-2 text-[10px] leading-4 sm:grid-cols-[minmax(140px,0.85fr)_minmax(0,1.15fr)]"><span className="font-bold text-slate-700">{label}</span><span className={label === "Website" || label === "Support Email" ? "break-all text-blue-600" : "break-words text-slate-600"}>{value}</span></div>)}</div></section>;
}

function LegacySystemInfoView() {
  const summary = [["System Name", "BDU Smart Store", Monitor, "bg-blue-50 text-blue-600"], ["System Version", "v1.0.0", Code2, "bg-cyan-50 text-cyan-600"], ["Database", "MongoDB 7.x", Database, "bg-emerald-50 text-emerald-600"], ["System Environment", "MERN + Vite", Server, "bg-amber-50 text-amber-600"], ["System Time", "May 11, 2025 02:36 AM", CalendarDays, "bg-violet-50 text-violet-600"]];
  return <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-5">{summary.map(([label, value, Icon, tone]) => <div key={label} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start gap-3"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tone}`}><Icon className="h-5 w-5" /></span><div><p className="text-[10px] font-bold text-slate-500">{label}</p><p className="mt-1 text-xs font-extrabold text-slate-800">{value}</p><p className="mt-2 text-[9px] text-slate-500">{label === "System Name" ? "Your system name" : label === "System Version" ? "Current system version" : label === "Database" ? "Document database engine" : label === "System Environment" ? "Application stack" : "Server date & time"}</p></div></div></div>)}</div><div className="grid gap-4 2xl:grid-cols-2"><InfoTable title="Application Information" Icon={Info} rows={infoRows.application} /><InfoTable title="Server Information" Icon={Server} rows={infoRows.server} /></div><div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr_0.95fr]"><InfoTable title="Database Information" Icon={Database} rows={infoRows.database} /><section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><h2 className="mb-4 flex items-center gap-2 text-xs font-extrabold text-slate-800"><HardDrive className="h-4 w-4 text-emerald-600" />System Usage</h2>{[["Disk Usage", "48%", "4.82 GB / 10 GB", "w-[48%] bg-blue-600"], ["Database Size", "128 MB", "", "w-[28%] bg-cyan-500"], ["Backup Storage Used", "2.35 GB", "of 10 GB", "w-[24%] bg-amber-500"]].map(([label, value, detail, width]) => <div key={label} className="mb-5 last:mb-0"><div className="flex justify-between text-[10px] font-bold text-slate-700"><span>{label}</span><span>{value}</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${width}`} /></div>{detail && <p className="mt-1 text-[9px] text-slate-500">{detail}</p>}</div>)}<p className="mt-5 flex items-center gap-1 text-[9px] text-slate-500"><RefreshCw className="h-3 w-3" />Last updated: May 11, 2025 02:36 AM</p></section><section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><h2 className="mb-4 flex items-center gap-2 text-xs font-extrabold text-slate-800"><CheckCircle2 className="h-4 w-4 text-emerald-600" />System Status</h2>{[["Application Status", "Running"], ["Database Connection", "Connected"], ["Email Service", "Active"], ["Backup Service", "Active"], ["Storage Status", "Healthy"], ["License Status", "Valid"]].map(([label, value]) => <div key={label} className="flex items-center justify-between border-b border-slate-100 py-2 text-[10px] last:border-0"><span className="flex items-center gap-2 text-slate-700"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />{label}</span><span className="font-semibold text-slate-600">{value}</span></div>)}</section></div><div className="flex items-center gap-2 rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-[10px] font-semibold text-blue-600"><Info className="h-4 w-4 shrink-0" />This information helps you understand your system configuration and status.</div></div>;
}

void LegacySystemInfoView;

function SystemInfoView({ settings }) {
  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState("");
  const [checking, setChecking] = useState(true);
  const [responseTime, setResponseTime] = useState(null);
  const [checkedAt, setCheckedAt] = useState(null);
  const [copied, setCopied] = useState(false);

  const refreshHealth = useCallback(async () => {
    const startedAt = performance.now();
    setChecking(true);
    try {
      const { data } = await dashboardService.health();
      setHealth(data);
      setResponseTime(Math.round(performance.now() - startedAt));
      setCheckedAt(new Date());
      setHealthError("");
    } catch (requestError) {
      setHealthError(requestError.response?.data?.message || "The system health endpoint is unavailable.");
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    const initialRefresh = window.setTimeout(() => void refreshHealth(), 0);
    const refreshInterval = window.setInterval(() => void refreshHealth(), 30000);
    return () => {
      window.clearTimeout(initialRefresh);
      window.clearInterval(refreshInterval);
    };
  }, [refreshHealth]);

  const serverTime = health?.timestamp
    ? new Date(health.timestamp).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "medium" })
    : "Not available";
  const apiStatus = healthError ? "Unavailable" : health?.status || "Checking";
  const databaseStatus = health?.database || "Unknown";
  const statusTone = apiStatus === "ok" ? "text-emerald-700" : apiStatus === "Checking" ? "text-amber-700" : "text-red-700";
  const summary = [
    ["System Name", settings?.systemName || "BDU Smart Store", Monitor, "bg-blue-50 text-blue-700"],
    ["API Status", apiStatus, Activity, `${apiStatus === "ok" ? "bg-emerald-50 text-emerald-700" : apiStatus === "Checking" ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700"}`],
    ["Database", databaseStatus, Database, databaseStatus === "connected" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"],
    ["Environment", import.meta.env.MODE, Server, "bg-cyan-50 text-cyan-700"],
    ["Server Time", serverTime, CalendarDays, "bg-amber-50 text-amber-700"],
  ];
  const applicationRows = [
    ["Configured system name", settings?.systemName || "BDU Smart Store"],
    ["Short name", settings?.shortName || "Not configured"],
    ["Default language", settings?.language || "Not configured"],
    ["Currency", settings?.currency || "Not configured"],
    ["Configured timezone", settings?.timezone || "Not configured"],
    ["Browser timezone", Intl.DateTimeFormat().resolvedOptions().timeZone || "Unknown"],
    ["Web origin", window.location.origin],
    ["Build mode", import.meta.env.MODE],
  ];
  const serverRows = [
    ["API service", health?.service || "Unavailable"],
    ["Health status", apiStatus],
    ["Health response time", responseTime === null ? "Not measured" : `${responseTime} ms`],
    ["Server timestamp", serverTime],
    ["Last checked in browser", checkedAt?.toLocaleString() || "Not checked"],
    ["Automatic refresh", "Every 30 seconds"],
  ];
  const databaseRows = [
    ["Connection status", databaseStatus],
    ["Reported by", "Live API health check"],
    ["Last server report", serverTime],
  ];

  const copyDiagnostics = async () => {
    const diagnostics = [
      `System: ${settings?.systemName || "BDU Smart Store"}`,
      `API status: ${apiStatus}`,
      `Database: ${databaseStatus}`,
      `Environment: ${import.meta.env.MODE}`,
      `Server time: ${serverTime}`,
      `Response time: ${responseTime === null ? "Not measured" : `${responseTime} ms`}`,
      `Web origin: ${window.location.origin}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(diagnostics);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setHealthError("Clipboard access is unavailable in this browser.");
    }
  };

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div><h2 className="text-sm font-extrabold text-slate-900">Live system status</h2><p className="mt-1 text-[10px] text-slate-500">Health checks refresh automatically every 30 seconds.</p></div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => void copyDiagnostics()} className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-700 hover:bg-slate-50"><Copy className="h-3.5 w-3.5" />{copied ? "Copied" : "Copy diagnostics"}</button>
        <button type="button" onClick={() => void refreshHealth()} disabled={checking} className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-3 py-2 text-[10px] font-bold text-white hover:bg-blue-800 disabled:opacity-60"><RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />{checking ? "Checking..." : "Refresh status"}</button>
      </div>
    </div>
    {healthError && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{healthError}</div>}
    <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-5">{summary.map(([label, value, Icon, tone]) => <section key={label} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start gap-3"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tone}`}><Icon className="h-5 w-5" /></span><div className="min-w-0"><p className="text-[10px] font-bold text-slate-500">{label}</p><p className={`mt-1 break-words text-xs font-extrabold ${label === "API Status" ? statusTone : "text-slate-800"}`}>{value}</p></div></div></section>)}</div>
    <div className="grid gap-4 2xl:grid-cols-2"><InfoTable title="Application Configuration" Icon={Info} rows={applicationRows} /><InfoTable title="API Health" Icon={Server} rows={serverRows} /></div>
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]"><InfoTable title="Database Health" Icon={Database} rows={databaseRows} /><section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><h2 className="mb-3 flex items-center gap-2 text-xs font-extrabold text-slate-800"><Activity className="h-4 w-4 text-blue-700" />Health check result</h2><div className="flex items-start gap-3 rounded-md border border-slate-100 bg-slate-50 p-4"><span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${apiStatus === "ok" ? "bg-emerald-500" : apiStatus === "Checking" ? "animate-pulse bg-amber-500" : "bg-red-500"}`} /><div><p className="text-xs font-bold text-slate-800">{apiStatus === "ok" ? "API and database are responding" : apiStatus === "Checking" ? "Checking API and database" : "Health check needs attention"}</p><p className="mt-1 text-[10px] leading-5 text-slate-600">{healthError || `The server reports database connectivity as ${databaseStatus}. Response time was ${responseTime === null ? "not measured" : `${responseTime} ms`}.`}</p></div></div><p className="mt-3 text-[9px] text-slate-500">Status is reported by the API health endpoint; storage capacity and database size are not exposed by the current service.</p></section></div>
  </div>;
}

export default function SystemSettingsView({ propertyAdmin = false }) {
  const [settings, setSettings] = useState(initialSettings);
  const propertyAdminTabs = systemTabs.filter(([label]) => ["General Settings", "Store Settings", "Inventory Settings", "Notification Settings", "Backup Settings"].includes(label));
  const visibleTabs = propertyAdmin ? propertyAdminTabs : systemTabs;
  const [activeTab, setActiveTab] = useState("General Settings");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const update = (key) => (event) => { setSaved(false); setSettings((current) => ({ ...current, [key]: event.target.value })); };
  useEffect(() => {
    let active = true;
    settingsService.get("general").then(({ data }) => { if (active) setSettings((current) => ({ ...current, ...data.data })); }).catch((requestError) => { if (active) setError(requestError.response?.data?.message || "Unable to load saved general settings."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const saveSettings = async (event) => { event.preventDefault(); setSaved(false); setError(""); try { const response = await settingsService.update("general", settings); setSettings((current) => ({ ...current, ...response.data.data })); setSaved(true); } catch (requestError) { setError(requestError.response?.data?.message || "General settings could not be saved."); } };

  return (
    <form onSubmit={saveSettings} className="min-h-[calc(100vh-72px)] bg-[#f7faff] p-4 sm:p-5 lg:p-7">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold text-slate-400"><span>Dashboard</span><span>›</span><span>{propertyAdmin ? "Property Administration" : "System Settings"}</span><span>›</span><span className="text-blue-600">{activeTab}</span></div><h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{propertyAdmin ? "Property Administration Settings" : activeTab}</h1><p className="mt-1 text-xs text-slate-500">{activeTab === "System Info" ? "View detailed information about your system." : propertyAdmin ? "Configure store operations, inventory controls, notifications, and backups." : "Configure general system preferences and core settings."}</p></div>
        {activeTab !== "System Info" && <div className="flex items-center gap-3">{saved && <span className="flex items-center gap-1 text-xs font-bold text-emerald-600"><Check className="h-4 w-4" />Saved</span>}<button type="submit" disabled={loading} className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"><Save className="h-4 w-4" />{loading ? "Loading..." : "Save Changes"}</button></div>}
      </div>
      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{error}</div>}

      <div className="grid gap-4 xl:grid-cols-[180px_minmax(0,1fr)]">
        <aside className="h-fit rounded-lg border border-slate-200 bg-white p-2 shadow-sm">{visibleTabs.map(([label, Icon]) => <button key={label} type="button" onClick={() => setActiveTab(label)} className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-xs font-semibold ${activeTab === label ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50"}`}><Icon className="h-4 w-4 shrink-0" />{label}</button>)}</aside>

        {activeTab === "System Info" ? <SystemInfoView settings={settings} /> : activeTab === "Store Settings" ? <StoreSettingsView /> : activeTab === "Notification Settings" ? <NotificationSettingsView /> : activeTab === "Inventory Settings" ? <InventorySettingsView /> : activeTab === "Security Settings" ? <SecuritySettingsView /> : activeTab === "Backup Settings" ? <BackupSettingsView /> : activeTab === "Email Settings" ? <EmailSettingsView /> : <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-7">
          <div className="mb-5"><h2 className="text-base font-extrabold text-slate-800">General Settings</h2><p className="mt-1 text-xs text-slate-500">Manage basic system information and preferences.</p></div>
          <div className="grid gap-x-7 gap-y-5 lg:grid-cols-2">
            <TextField label="System Name" value={settings.systemName} onChange={update("systemName")} /><TextField label="System Short Name" value={settings.shortName} onChange={update("shortName")} />
            <SelectField label="Default Language" value={settings.language} onChange={update("language")} options={["English", "Amharic", "Afaan Oromo"]} icon={Globe2} /><SelectField label="Date Format" value={settings.dateFormat} onChange={update("dateFormat")} options={["May 11, 2025 (MM/DD/YYYY)", "11/05/2025 (DD/MM/YYYY)", "2025-05-11 (YYYY-MM-DD)"]} icon={CalendarDays} />
            <SelectField label="Time Format" value={settings.timeFormat} onChange={update("timeFormat")} options={["12 Hour (hh:mm AM/PM)", "24 Hour (HH:mm)"]} /><SelectField label="Currency" value={settings.currency} onChange={update("currency")} options={["ETB - Ethiopian Birr", "USD - US Dollar", "EUR - Euro"]} icon={SlidersHorizontal} />
            <SelectField label="Timezone" value={settings.timezone} onChange={update("timezone")} options={["(GMT+03:00) Addis Ababa", "(GMT+00:00) UTC", "(GMT+01:00) Central European Time"]} icon={Globe2} /><SelectField label="Fiscal Year Start Month" value={settings.fiscalMonth} onChange={update("fiscalMonth")} options={["July", "January", "September"]} icon={CalendarDays} />

            <div className="grid gap-5 lg:col-span-2 lg:grid-cols-2"><div><span className="block text-[11px] font-bold text-slate-700">System Logo</span><div className="mt-1.5 flex h-24 items-center gap-5 rounded-md border border-slate-200 px-4"><div className="flex h-16 w-16 items-center justify-center rounded-md bg-slate-50 p-1"><img src={bduLogo} alt="BDU Smart Store logo" className="h-full w-full object-contain" /></div><div><button type="button" className="text-xs font-bold text-slate-700 hover:text-blue-600">Click to change logo</button><small className="mt-1 block text-[10px] text-slate-500">PNG, JPG or SVG (Max. 2MB)</small></div></div></div><div><span className="block text-[11px] font-bold text-slate-700">System Favicon</span><div className="mt-1.5 flex h-24 items-center gap-5 rounded-md border border-slate-200 px-4"><div className="flex h-16 w-16 items-center justify-center rounded-md bg-slate-50 p-3"><img src={bduLogo} alt="BDU Smart Store favicon" className="h-full w-full object-contain" /></div><div><button type="button" className="text-xs font-bold text-slate-700 hover:text-blue-600">Click to change favicon</button><small className="mt-1 block text-[10px] text-slate-500">ICO, PNG (Max. 1MB)</small></div></div></div></div>
            <label className="block text-[11px] font-bold text-slate-700 lg:col-span-2">Footer Text<input value={settings.footerText} onChange={update("footerText")} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /><small className="mt-1 block text-[10px] font-normal text-slate-500">This text will be displayed in the system footer.</small></label>
          </div>
          <div className="mt-5 flex items-center gap-2 rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-[10px] font-semibold text-blue-600"><Info className="h-4 w-4 shrink-0" />These settings apply across the entire system.</div>
        </section>}
      </div>
    </form>
  );
}