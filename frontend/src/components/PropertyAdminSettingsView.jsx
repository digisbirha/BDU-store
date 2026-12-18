import { useEffect, useState } from "react";
import {
  Bell,
  Check,
  ClipboardCheck,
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
  storeName: "BDU Main Store",
  storeLocation: "Bahir Dar University",
  storeType: "Main Store",
  storeStatus: "Active",
  authorizationRequired: true,
  allowPartialAuthorization: true,
  requireAuthorizationRemarks: false,
  lowStockThreshold: 10,
  minimumStock: 0,
  reorderQuantity: 50,
  allowNegativeStock: false,
  showZeroStock: false,
  automaticInventoryUpdate: true,
  adjustmentApproval: true,
  notificationsEnabled: true,
  inAppNotifications: true,
  emailNotifications: false,
  smsNotifications: false,
  unreadCount: "Yes",
  notificationPhone: "",
};

function Field({ label, value, onChange, type = "text", helper }) {
  return <label className="block text-xs font-bold text-slate-700">{label}<input type={type} min={type === "number" ? 0 : undefined} value={value} onChange={onChange} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />{helper && <small className="mt-1 block text-xs font-normal text-slate-500">{helper}</small>}</label>;
}

function Toggle({ label, description, value, onChange }) {
  return <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-3 last:border-0"><span><b className="block text-xs text-slate-700">{label}</b><small className="mt-0.5 block text-xs font-normal text-slate-500">{description}</small></span><button type="button" aria-label={`Toggle ${label}`} aria-pressed={value} onClick={onChange} className={`relative h-6 w-11 shrink-0 rounded-full ${value ? "bg-emerald-600" : "bg-slate-300"}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${value ? "left-6" : "left-1"}`} /></button></div>;
}

function Panel({ title, description, children }) {
  return <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="text-base font-extrabold text-slate-800">{title}</h2>{description && <p className="mt-1 text-sm text-slate-500">{description}</p>}<div className="mt-4">{children}</div></section>;
}

export default function PropertyAdminSettingsView({ onNavigate }) {
  const [activeTab, setActiveTab] = useState("General");
  const [settings, setSettings] = useState(initialSettings);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const update = (key) => (event) => { setSaved(false); setNotice(""); setSettings((current) => ({ ...current, [key]: event.target.value })); };
  const toggle = (key) => () => { setSaved(false); setNotice(""); setSettings((current) => ({ ...current, [key]: !current[key] })); };
  useEffect(() => {
    Promise.all(["workflow", "inventory", "store", "notifications"].map((section) => settingsService.get(section)))
      .then(([workflowResponse, inventoryResponse, storeResponse, notificationsResponse]) => {
        const workflow = workflowResponse.data.data;
        const inventory = inventoryResponse.data.data;
        const store = storeResponse.data.data;
        const notifications = notificationsResponse.data.data;
        setSettings({
          storeName: store.name,
          storeLocation: store.location,
          storeType: store.type,
          storeStatus: store.status,
          authorizationRequired: workflow.requireAuthorization,
          requireAuthorizationRemarks: workflow.requireApprovalRemarks,
          allowPartialAuthorization: workflow.allowPartialIssue,
          lowStockThreshold: inventory.reorderLevel,
          minimumStock: inventory.minimumStock,
          reorderQuantity: inventory.reorderQuantity,
          allowNegativeStock: inventory.negativeStock,
          showZeroStock: inventory.withoutStock,
          automaticInventoryUpdate: inventory.automaticUpdate,
          adjustmentApproval: inventory.adjustmentApproval,
          notificationsEnabled: notifications.enabled,
          inAppNotifications: notifications.inApp,
          emailNotifications: notifications.email,
          smsNotifications: notifications.sms,
          unreadCount: notifications.unreadCount,
          notificationPhone: notifications.phone,
        });
        setLoaded(true);
      })
      .catch((requestError) => setError(requestError.response?.data?.message || "Unable to load saved Property Administrator settings."))
      .finally(() => setLoading(false));
  }, []);
  const saveSettings = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const results = await Promise.allSettled([
        settingsService.update("workflow", {
          requireAuthorization: settings.authorizationRequired,
          requireApprovalRemarks: settings.requireAuthorizationRemarks,
          allowPartialIssue: settings.allowPartialAuthorization,
        }),
        settingsService.update("inventory", {
          reorderLevel: settings.lowStockThreshold,
          minimumStock: settings.minimumStock,
          reorderQuantity: settings.reorderQuantity,
          negativeStock: settings.allowNegativeStock,
          withoutStock: settings.showZeroStock,
          automaticUpdate: settings.automaticInventoryUpdate,
          adjustmentApproval: settings.adjustmentApproval,
        }),
        settingsService.update("store", {
          name: settings.storeName,
          location: settings.storeLocation,
          type: settings.storeType,
          status: settings.storeStatus,
        }),
        settingsService.update("notifications", {
          enabled: settings.notificationsEnabled,
          inApp: settings.inAppNotifications,
          email: settings.emailNotifications,
          sms: settings.smsNotifications,
          unreadCount: settings.unreadCount,
          phone: settings.notificationPhone,
        }),
      ]);
      const failures = results.filter((result) => result.status === "rejected");
      if (failures.length) {
        const detail = failures[0].reason.response?.data?.message;
        throw new Error(`${failures.length} settings section${failures.length === 1 ? "" : "s"} could not be saved; other sections may already be updated.${detail ? ` ${detail}` : ""}`);
      }
      setSaved(true);
    } catch (requestError) {
      setError(requestError.message || "Settings could not be saved.");
    } finally {
      setSaving(false);
    }
  };
  const resetSettings = () => {
    setSettings(initialSettings);
    setSaved(false);
    setNotice("Default values are shown. Select Save Changes to persist them.");
    setError("");
  };

  const content = {
    General: <Panel title="Store Profile" description="These store details are saved to the shared operational settings."><div className="grid gap-4 lg:grid-cols-2"><Field label="Store Name" value={settings.storeName} onChange={update("storeName")} /><Field label="Store Location" value={settings.storeLocation} onChange={update("storeLocation")} /><Field label="Store Type" value={settings.storeType} onChange={update("storeType")} /><label className="block text-[11px] font-bold text-slate-700">Store Status<select value={settings.storeStatus} onChange={update("storeStatus")} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal text-slate-700"><option>Active</option><option>Inactive</option></select></label><div className="rounded-md border border-emerald-100 bg-emerald-50 p-3 text-[10px] text-emerald-800 lg:col-span-2"><Store className="mb-1 h-4 w-4" /><b>Role scope</b><p className="mt-1">Authorize approved requests, manage inventory, assign storekeepers, and review operational reports.</p></div></div></Panel>,
    "Request & Approval": <Panel title="Request & Approval Workflow" description="These controls are applied by the request authorization workflow."><Toggle label="Require Property Administrator authorization" description="Approved requests must be authorized before storekeeper assignment." value={settings.authorizationRequired} onChange={toggle("authorizationRequired")} /><Toggle label="Allow partial authorization" description="Permit selected request items to be authorized separately." value={settings.allowPartialAuthorization} onChange={toggle("allowPartialAuthorization")} /></Panel>,
    Authorization: <Panel title="Authorization Rules" description="Persisted rules used when approving and authorizing requests."><Toggle label="Require remarks for authorization decisions" description="Require a reason when a request is authorized or returned." value={settings.requireAuthorizationRemarks} onChange={toggle("requireAuthorizationRemarks")} /><div className="mt-4 rounded-md border border-blue-100 bg-blue-50 p-3 text-[10px] text-blue-700"><ShieldCheck className="mb-1 h-4 w-4" /><b>Workflow</b><p className="mt-1">Review request details and availability, authorize or return with remarks, then assign the request to a storekeeper.</p></div></Panel>,
    Inventory: <Panel title="Inventory Controls" description="Set the stock thresholds and adjustment controls used by inventory workflows."><div className="grid gap-4 sm:grid-cols-3"><Field label="Low Stock Threshold" type="number" value={settings.lowStockThreshold} onChange={update("lowStockThreshold")} helper="Items at or below this quantity appear in the attention queue." /><Field label="Minimum Stock" type="number" value={settings.minimumStock} onChange={update("minimumStock")} /><Field label="Reorder Quantity" type="number" value={settings.reorderQuantity} onChange={update("reorderQuantity")} /></div><div className="mt-3"><Toggle label="Allow negative stock" description="Permit inventory counts below zero." value={settings.allowNegativeStock} onChange={toggle("allowNegativeStock")} /><Toggle label="Show zero-stock items" description="Include items with no available stock in inventory views." value={settings.showZeroStock} onChange={toggle("showZeroStock")} /><Toggle label="Automatically update stock" description="Apply inventory changes when transactions are completed." value={settings.automaticInventoryUpdate} onChange={toggle("automaticInventoryUpdate")} /><Toggle label="Require approval for adjustments" description="Route inventory adjustments through the approval workflow." value={settings.adjustmentApproval} onChange={toggle("adjustmentApproval")} /></div></Panel>,
    "Storekeeper Assignment": <Panel title="Storekeeper Assignment" description="Assignments are controlled by the live request workflow rather than automatic rules."><div className="rounded-md border border-amber-100 bg-amber-50 p-3 text-[10px] text-amber-800"><Users className="mb-1 h-4 w-4" /><b>Manual assignment</b><p className="mt-1">Choose the responsible storekeeper for each authorized request. This prevents unattended or unexpected assignment.</p><button type="button" onClick={() => onNavigate?.("Assign to Storekeeper")} className="mt-3 rounded-md bg-amber-700 px-3 py-2 font-bold text-white hover:bg-amber-800">Open assignment queue</button></div></Panel>,
    Notifications: <Panel title="Operational Notifications" description="Save the notification channels used by the system. Delivery still depends on server channel configuration."><Toggle label="Enable notifications" description="Master switch for system notification delivery." value={settings.notificationsEnabled} onChange={toggle("notificationsEnabled")} /><Toggle label="In-app notifications" description="Show operational notifications in the application." value={settings.inAppNotifications} onChange={toggle("inAppNotifications")} /><Toggle label="Email notifications" description="Enable email notifications when email delivery is configured." value={settings.emailNotifications} onChange={toggle("emailNotifications")} /><Toggle label="SMS notifications" description="Enable SMS notifications when an SMS provider is configured." value={settings.smsNotifications} onChange={toggle("smsNotifications")} /><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="block text-[11px] font-bold text-slate-700">Include unread count<select value={settings.unreadCount} onChange={update("unreadCount")} className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal text-slate-700"><option>Yes</option><option>No</option></select></label><Field label="SMS contact phone" value={settings.notificationPhone} onChange={update("notificationPhone")} helper="Used only if SMS delivery is configured." /></div></Panel>,
  }[activeTab];

  return <form onSubmit={saveSettings} className="min-h-[calc(100vh-72px)] bg-[#f7faff] p-4 sm:p-5 lg:p-7">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400"><span>Dashboard</span><span>›</span><span>Property Administration</span><span>›</span><span className="text-emerald-700">Settings</span></div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Property Administrator Settings</h1>
        <p className="mt-1 text-xs text-slate-500">Manage persisted store, workflow, inventory, and notification settings.</p>
      </div>
      {saved && <span className="flex items-center gap-1 text-xs font-bold text-emerald-600"><Check className="h-4 w-4" />Saved to system</span>}
    </div>
    {error && <p role="alert" className="mb-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</p>}
    {notice && <p role="status" className="mb-3 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">{notice}</p>}
    {loading ? <p role="status" className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading saved settings...</p> : !loaded ? <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">Settings were not loaded, so they cannot be safely edited. Refresh the page to try again.</div> : <>
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
        {tabs.map(([label, Icon]) => <button key={label} type="button" onClick={() => { setActiveTab(label); setSaved(false); }} className={`flex shrink-0 items-center gap-2 rounded-md px-4 py-3 text-xs font-bold ${activeTab === label ? "bg-emerald-50 text-emerald-700" : "text-slate-600 hover:bg-slate-50"}`}><Icon className="h-4 w-4" />{label}</button>)}
      </div>
      <div className="w-full max-w-none">{content}</div>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" disabled={saving} onClick={resetSettings} className="rounded-md border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Reset defaults</button>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"><Save className="h-4 w-4" />{saving ? "Saving..." : "Save Changes"}</button>
      </div>
    </>}
  </form>;
}
