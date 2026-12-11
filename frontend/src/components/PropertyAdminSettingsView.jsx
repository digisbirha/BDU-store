import { useState } from "react";
import { useEffect } from "react";
import {
  Bell,
  Check,
  ClipboardCheck,
  FileText,
  History,
  Package,
  Save,
  Settings2,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import settingsService from "../services/settingsService";

const tabs = [
  ["General", Settings2],
  ["Request & Approval", ClipboardCheck],
  ["Authorization", ShieldCheck],
  ["Inventory", Package],
  ["Storekeeper Assignment", Users],
  ["Notifications", Bell],
];

const initialSettings = {
  storeName: "BDU University Main Store",
  storeLocation: "Bahir Dar University",
  contactEmail: "store@bdu.edu.et",
  authorizationRequired: true,
  budgetCheck: true,
  allowPartialAuthorization: true,
  requireAuthorizationRemarks: true,
  autoAssignStorekeeper: false,
  assignmentNotifications: true,
  lowStockThreshold: 10,
  outOfStockAlerts: true,
  emailNotifications: true,
  auditRetention: "12 months",
};

function Field({ label, value, onChange, type = "text", helper }) {
  return <label className="block text-[11px] font-bold text-slate-700">{label}<input type={type} value={value} onChange={onChange} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />{helper && <small className="mt-1 block text-[10px] font-normal text-slate-500">{helper}</small>}</label>;
}

function Toggle({ label, description, value, onChange }) {
  return <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-3 last:border-0"><span><b className="block text-[11px] text-slate-700">{label}</b><small className="mt-0.5 block text-[10px] font-normal text-slate-500">{description}</small></span><button type="button" aria-label={`Toggle ${label}`} aria-pressed={value} onClick={onChange} className={`relative h-5 w-10 shrink-0 rounded-full ${value ? "bg-emerald-600" : "bg-slate-300"}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${value ? "left-5" : "left-0.5"}`} /></button></div>;
}

function Panel({ title, description, children }) {
  return <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><h2 className="text-sm font-extrabold text-slate-800">{title}</h2>{description && <p className="mt-1 text-[11px] text-slate-500">{description}</p>}<div className="mt-4">{children}</div></section>;
}

export default function PropertyAdminSettingsView({ onNavigate }) {
  const [activeTab, setActiveTab] = useState("General");
  const [settings, setSettings] = useState(() => {
    return initialSettings;
  });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const update = (key) => (event) => { setSaved(false); setSettings((current) => ({ ...current, [key]: event.target.value })); };
  const toggle = (key) => () => { setSaved(false); setSettings((current) => ({ ...current, [key]: !current[key] })); };
  useEffect(() => {
    Promise.all(['workflow', 'inventory', 'store', 'notifications'].map((section) => settingsService.get(section))).then(([workflow, inventory, store, notifications]) => setSettings((current) => ({ ...current, authorizationRequired: workflow.data.data.requireAuthorization, requireAuthorizationRemarks: workflow.data.data.requireApprovalRemarks, allowPartialAuthorization: workflow.data.data.allowPartialIssue, lowStockThreshold: inventory.data.data.reorderLevel, storeName: store.data.data.name, storeLocation: store.data.data.location, emailNotifications: notifications.data.data.email, assignmentNotifications: notifications.data.data.inApp }))).catch(() => setError('Unable to load saved Property Administrator settings.')).finally(() => setLoading(false));
  }, []);
  const saveSettings = async (event) => { event.preventDefault(); try { await Promise.all([settingsService.update('workflow', { requireAuthorization: settings.authorizationRequired, requireApprovalRemarks: settings.requireAuthorizationRemarks, allowPartialIssue: settings.allowPartialAuthorization }), settingsService.update('inventory', { reorderLevel: settings.lowStockThreshold }), settingsService.update('store', { name: settings.storeName, location: settings.storeLocation }), settingsService.update('notifications', { email: settings.emailNotifications, inApp: settings.assignmentNotifications })]); setSaved(true); setError(''); } catch { setError('Settings could not be saved.'); } };
  const resetSettings = () => { setSettings(initialSettings); setSaved(false); };

  const content = {
    General: <Panel title="Property Administrator Settings" description="Configure the store operations managed by the Property Administrator in the BDU workflow."><div className="grid gap-4 lg:grid-cols-2"><Field label="Store Name" value={settings.storeName} onChange={update("storeName")} /><Field label="Store Location" value={settings.storeLocation} onChange={update("storeLocation")} /><Field label="Operations Contact Email" value={settings.contactEmail} onChange={update("contactEmail")} /><div className="rounded-md border border-emerald-100 bg-emerald-50 p-3 text-[10px] text-emerald-800"><Store className="mb-1 h-4 w-4" /><b>Role scope</b><p className="mt-1">Authorize approved requests, manage inventory, assign storekeepers, and review operational reports.</p></div></div></Panel>,
    "Request & Approval": <Panel title="Request & Approval Workflow" description="Controls the transition from Head approval to Property Administrator authorization."><Toggle label="Require Property Administrator authorization" description="Approved requests must be authorized before storekeeper assignment." value={settings.authorizationRequired} onChange={toggle("authorizationRequired")} /><Toggle label="Check budget before authorization" description="Prompt the administrator to verify budget availability before authorizing." value={settings.budgetCheck} onChange={toggle("budgetCheck")} /><Toggle label="Allow partial authorization" description="Permit selected request items to be authorized separately." value={settings.allowPartialAuthorization} onChange={toggle("allowPartialAuthorization")} /></Panel>,
    Authorization: <Panel title="Authorization Rules" description="Keep authorization decisions traceable and aligned with the workflow diagram."><Toggle label="Require remarks for authorization decisions" description="Require a reason when a request is authorized or returned." value={settings.requireAuthorizationRemarks} onChange={toggle("requireAuthorizationRemarks")} /><div className="mt-4 rounded-md border border-blue-100 bg-blue-50 p-3 text-[10px] text-blue-700"><ShieldCheck className="mb-1 h-4 w-4" /><b>Recommended sequence</b><p className="mt-1">Review request details, check item availability and budget, authorize or return with remarks, then assign the request to a storekeeper.</p></div></Panel>,
    Inventory: <Panel title="Inventory Controls" description="Configure stock attention rules used during authorization and reporting."><div className="grid gap-4 lg:grid-cols-2"><Field label="Low Stock Threshold" type="number" value={settings.lowStockThreshold} onChange={update("lowStockThreshold")} helper="Items at or below this quantity appear in the attention queue." /><div className="pt-1"><Toggle label="Enable out-of-stock alerts" description="Notify the Property Administrator when an item reaches zero." value={settings.outOfStockAlerts} onChange={toggle("outOfStockAlerts")} /></div></div></Panel>,
    "Storekeeper Assignment": <Panel title="Storekeeper Assignment" description="Control how authorized requests move to store operations."><Toggle label="Automatically assign available storekeeper" description="Assign authorized requests to the next available storekeeper." value={settings.autoAssignStorekeeper} onChange={toggle("autoAssignStorekeeper")} /><Toggle label="Notify storekeeper after assignment" description="Send an in-app notification when a request is assigned." value={settings.assignmentNotifications} onChange={toggle("assignmentNotifications")} /><div className="mt-4 rounded-md border border-amber-100 bg-amber-50 p-3 text-[10px] text-amber-800"><Users className="mb-1 h-4 w-4" /><b>Operational responsibility</b><p className="mt-1">Storekeepers issue items and update stock. The Property Administrator controls assignment and monitors completion.</p></div></Panel>,
    Notifications: <Panel title="Operational Notifications" description="Choose which workflow events should reach the Property Administrator."><Toggle label="Email notifications" description="Receive authorization, assignment, inventory, and report alerts by email." value={settings.emailNotifications} onChange={toggle("emailNotifications")} /><Toggle label="Assignment notifications" description="Notify the responsible storekeeper when work is assigned." value={settings.assignmentNotifications} onChange={toggle("assignmentNotifications")} /></Panel>,
    "Reports & Audit Logs": <Panel title="Reports & Audit Logs" description="Keep the operational history needed for accountability and monitoring."><label className="block max-w-sm text-[11px] font-bold text-slate-700">Audit history retention<select value={settings.auditRetention} onChange={update("auditRetention")} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal text-slate-700 outline-none focus:border-emerald-500"><option>3 months</option><option>6 months</option><option>12 months</option><option>24 months</option></select></label><div className="mt-4 grid gap-3 sm:grid-cols-3"><button type="button" onClick={() => onNavigate?.("Audit Logs")} className="rounded-md bg-slate-50 p-3 text-left text-[10px] hover:bg-emerald-50"><History className="mb-1 h-4 w-4 text-emerald-600" /><b>Audit activity</b><p className="mt-1 text-slate-500">Review authorization and inventory changes.</p></button><button type="button" onClick={() => onNavigate?.("Reports")} className="rounded-md bg-slate-50 p-3 text-left text-[10px] hover:bg-blue-50"><FileText className="mb-1 h-4 w-4 text-blue-600" /><b>Reports</b><p className="mt-1 text-slate-500">Monitor stock, request, and issue reports.</p></button><button type="button" onClick={() => onNavigate?.("Inventory Overview")} className="rounded-md bg-slate-50 p-3 text-left text-[10px] hover:bg-amber-50"><Package className="mb-1 h-4 w-4 text-amber-600" /><b>Stock monitoring</b><p className="mt-1 text-slate-500">Track low and out-of-stock risk.</p></button></div></Panel>,
  }[activeTab];

  return <form onSubmit={saveSettings} className="min-h-[calc(100vh-72px)] bg-[#f7faff] p-4 sm:p-5 lg:p-7"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold text-slate-400"><span>Dashboard</span><span>›</span><span>Property Administration</span><span>›</span><span className="text-emerald-700">Settings</span></div><h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Property Administrator Settings</h1><p className="mt-1 text-xs text-slate-500">Configure authorization, inventory, storekeeper assignment, notifications, and operational reports.</p></div>{saved && <span className="flex items-center gap-1 text-xs font-bold text-emerald-600"><Check className="h-4 w-4" />Saved locally</span>}</div><div className="mb-4 flex gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1 shadow-sm">{tabs.map(([label, Icon]) => <button key={label} type="button" onClick={() => { setActiveTab(label); setSaved(false); }} className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-2.5 text-[10px] font-bold ${activeTab === label ? "bg-emerald-50 text-emerald-700" : "text-slate-600 hover:bg-slate-50"}`}><Icon className="h-3.5 w-3.5" />{label}</button>)}</div><div className="max-w-[1180px]">{content}</div><div className="mt-4 flex justify-end gap-2"><button type="button" onClick={resetSettings} className="rounded-md border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50">Reset defaults</button><button type="submit" className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"><Save className="h-4 w-4" />Save Changes</button></div></form>;
}
