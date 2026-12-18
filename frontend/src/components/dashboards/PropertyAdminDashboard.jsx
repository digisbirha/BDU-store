import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DEPARTMENTS } from "../../utils/constants";
import {
  Bell,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileWarning,
  Globe,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Palette,
  RefreshCw,
  ArrowRight,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import useNotifications from "../../hooks/useNotifications";
import { useDarkMode } from "../../hooks/useDarkMode";
import { useLanguage } from "../../hooks/useLanguage";
import dashboardService from "../../services/dashboardService";
import inventoryService from "../../services/inventoryService";
import requestService from "../../services/requestService";
import reportService from "../../services/reportService";
import bduLogo from "../../assets/logo.png";
import propertyCampusImage from "../../assets/image2.png";
import PropertyAdminSmartPanel from "../PropertyAdminSmartPanel";
import PropertyAdminSettingsWorkspace from "../PropertyAdminSettingsView";
import PropertyAdminRequestWorkflow from "./PropertyAdminRequestWorkflow";
import DashboardPagination from "./DashboardPagination";
import CategoriesManagementView from "../admin/CategoriesManagementView";
import MasterDataManagementView from "../admin/MasterDataManagementView";
import InventoryAdjustmentWorkflow from "../../pages/InventoryAdjustmentWorkflow";
import MaterialLossReportsPage from "../../pages/MaterialLossReportsPage";
import MaterialRequestTracking from "../requests/MaterialRequestTracking";
import RequesterHeaderClock from "../layout/RequesterHeaderClock";
import LanguageSwitcher from "../LanguageSwitcher";
import authService from "../../services/authService";
import { normalizeEthiopianPhone, validateEthiopianPhone } from "../../../../shared/ethiopianPhone.js";
import PropertyAdminAuditActivity from "./PropertyAdminAuditActivity";
import PropertyAdminLiveReports from "./PropertyAdminLiveReports";
import { openSmartChatWorkspace } from "../../utils/smartChat";

const navItems = [
  ["Dashboard", LayoutDashboard],
  ["Approved Requests", ClipboardCheck],
  ["Request Tracking", History],
  ["Authorize Requests", ShieldAlert],
  ["Assign to Storekeeper", Users],
  ["Inventory Overview", Warehouse],
  ["Stock Edit Approvals", ClipboardCheck],
  ["Items Management", Package],
  ["Categories", Package],
  ["Locations", Warehouse],
  ["Reports", FileSpreadsheet],
  ["Audit Logs", History],
  ["Loss Reports", FileWarning],
];
const approvedRequests = [
  [
    "REQ-2025-0012",
    "Abebe Kebede",
    "A4 Paper (ream)",
    "10",
    "11 May 2025",
    "Authorized",
  ],
  [
    "REQ-2025-0011",
    "Selam Tesfaye",
    "Blue Pen (pcs)",
    "20",
    "11 May 2025",
    "Authorized",
  ],
  [
    "REQ-2025-0010",
    "Yohannes A.",
    "Toner Cartridge",
    "1",
    "10 May 2025",
    "Authorized",
  ],
  [
    "REQ-2025-0009",
    "Hana Getachew",
    "Stapler Pin (box)",
    "2",
    "10 May 2025",
    "Pending",
  ],
  [
    "REQ-2025-0008",
    "Daniel Assefa",
    "File Folder (pcs)",
    "5",
    "09 May 2025",
    "Pending",
  ],
];
const assignments = [
  [
    "ASN-2025-0010",
    "REQ-2025-0012",
    "Mekonnen Alemu",
    "11 May 2025",
    "Assigned",
  ],
  [
    "ASN-2025-0009",
    "REQ-2025-0011",
    "Mekonnen Alemu",
    "11 May 2025",
    "Assigned",
  ],
  [
    "ASN-2025-0008",
    "REQ-2025-0010",
    "Mekonnen Alemu",
    "10 May 2025",
    "Assigned",
  ],
  [
    "ASN-2025-0007",
    "REQ-2025-0009",
    "Mekonnen Alemu",
    "10 May 2025",
    "Pending",
  ],
  [
    "ASN-2025-0006",
    "REQ-2025-0008",
    "Mekonnen Alemu",
    "09 May 2025",
    "Pending",
  ],
];

function PropertyAdminProfileAvatar({ name = "Property Administrator", profilePhoto = "", className = "h-8 w-8" }) {
  const { user } = useAuth();

  const initials = (name || "PA")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "PA";

  return (
    <div className={`flex ${className} items-center justify-center overflow-hidden rounded-full border border-emerald-200 bg-gradient-to-br from-emerald-100 to-emerald-50 text-[11px] font-black text-emerald-800 shadow-sm`}>
      {profilePhoto || user?.profilePhoto ? (
        <img src={profilePhoto || user.profilePhoto} alt={`${name} profile`} className="h-full w-full object-cover" />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}

function PropertyAdminAccountMenu({ displayName, profilePhoto, unreadCount: providedUnreadCount, activeView, onNavigate, onLogout }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const unreadCount = providedUnreadCount ?? 0;
  const { logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = onLogout || (() => { logout(); navigate("/login"); });
  const activeItem = activeView === "System Settings" ? "Settings" : activeView;

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const menuItems = [
    { label: "Profile", icon: UserRound },
    { label: "Notifications", icon: Bell },
    { label: "Settings", icon: Settings },
  ];

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Open profile menu"
        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 pr-3 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50"
      >
        <PropertyAdminProfileAvatar name={displayName} profilePhoto={profilePhoto} className="h-8 w-8" />
        <span className="hidden text-left sm:block">
          <span className="block text-xs font-bold">{displayName}</span>
          <span className="block text-[10px] text-slate-500">Property Administrator</span>
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div role="menu" aria-label="Property administrator account menu" className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/15">
          {menuItems.map(({ label, icon: Icon }) => {
            const active = activeItem === label;
            return (
              <button
                key={label}
                type="button"
                role="menuitem"
                aria-current={active ? "page" : undefined}
                onClick={() => { setOpen(false); onNavigate(label); }}
                className={`mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition first:mt-0 ${active ? "bg-[#2563eb] text-white shadow-sm" : "text-slate-700 hover:bg-slate-50"}`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-white" : "text-slate-500"}`} />
                <span className="flex-1">{label}</span>
                {label === "Notifications" && <span className={`min-w-6 rounded-full px-2 py-0.5 text-center text-[10px] font-extrabold ${active ? "bg-white/20 text-white" : "bg-sky-600 text-white"}`}>{unreadCount}</span>}
              </button>
            );
          })}
          <div className="my-2 border-t border-slate-100" />
          <div className="px-2 pb-1">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">Language</p>
            <LanguageSwitcher variant="property-admin" compact className="w-full" menuItem />
          </div>
          <div className="my-1 border-t border-slate-100" />
          <button type="button" role="menuitem" onClick={() => { setOpen(false); handleLogout(); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-rose-700 transition hover:bg-rose-50 hover:text-rose-800">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      )}
    </div>
  );
}

function PropertyAdminSearch({ onNavigate, requests = [] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);
  const searchRef = useRef(null);
  const results = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return [];

    const pages = [
      ...navItems.map(([label]) => label),
      "Notifications",
      "Profile",
      "Settings",
    ]
      .filter((label) => label.toLowerCase().includes(normalizedQuery))
      .map((label) => ({ key: `page-${label}`, title: label, detail: "Open Property Admin section", destination: label }));
    const matchingRequests = requests
      .filter((request) => [
        request.requestId,
        request.requestCode,
        request.purpose,
        request.status,
        request.department,
        request.requester?.name,
        request.requester?.email,
        request.printDocument?.documentNumber,
        request.printDocument?.fileName,
        request.printDocument?.originalName,
        ...(Array.isArray(request.items) ? request.items.flatMap((item) => [item.name, item.item?.name, item.itemName]) : []),
      ].filter(Boolean).join(" ").toLowerCase().includes(normalizedQuery))
      .map((request, index) => ({
        key: `request-${request._id || request.requestId || index}`,
        title: request.requestId || request.requestCode || "Material request",
        detail: `${request.requester?.name || "Requester"} · ${request.status || "Request"}`,
        destination: "Request Tracking",
      }));

    return [...pages, ...matchingRequests].slice(0, 7);
  }, [query, requests]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (event.key === "Escape") {
        setOpen(false);
      }
    };
    const handlePointerDown = (event) => {
      if (!searchRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, []);

  const selectResult = (destination) => {
    setQuery("");
    setOpen(false);
    onNavigate(destination);
  };

  return (
    <div ref={searchRef} className="relative min-w-0 flex-1 xl:max-w-[440px]">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (results[0]) selectResult(results[0].destination);
        }}
      >
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-800" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="Search requests, documents..."
          aria-label="Search Property Admin sections and recent requests"
          aria-expanded={open && Boolean(query.trim())}
          aria-controls="property-admin-search-results"
          className="h-11 w-full rounded-full border border-blue-100 bg-gradient-to-r from-[#f1f6ff] to-[#e9f1ff] pl-11 pr-20 text-xs font-medium text-slate-700 shadow-inner outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-blue-100 bg-white/80 px-2 py-1 text-[9px] font-semibold text-slate-500 sm:block">Ctrl K</kbd>
      </form>
      {open && query.trim() && (
        <div id="property-admin-search-results" role="listbox" className="absolute left-0 right-0 top-[calc(100%+8px)] z-[70] overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/15">
          {results.length ? results.map((result) => (
            <button
              key={result.key}
              type="button"
              role="option"
              aria-selected="false"
              onClick={() => selectResult(result.destination)}
              className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className="min-w-0">
                <b className="block truncate text-xs text-slate-800">{result.title}</b>
                <small className="mt-0.5 block truncate text-[10px] text-slate-500">{result.detail}</small>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
            </button>
          )) : (
            <p className="px-3 py-4 text-center text-xs text-slate-500">No matching sections or recent requests.</p>
          )}
        </div>
      )}
    </div>
  );
}

function PropertyAdminTopbar({ displayName, onNavigate, title, recentRequests = [] }) {
  const { language } = useLanguage();
  const {
    notifications,
    unreadCount,
    loading: notificationsLoading,
    error: notificationsError,
    refresh: refreshNotifications,
    markRead,
    markAllRead,
  } = useNotifications({ limit: 5 });
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationActionError, setNotificationActionError] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const notificationMenuRef = useRef(null);
  const notificationButtonRef = useRef(null);

  const handleRefreshNotifications = async () => {
    setNotificationActionError("");
    try {
      await refreshNotifications();
    } catch (requestError) {
      setNotificationActionError(requestError.response?.data?.message || "Unable to refresh notifications.");
    }
  };
  useEffect(() => {
    if (!notificationsOpen) return undefined;
    const handlePointerDown = (event) => {
      if (notificationMenuRef.current && !notificationMenuRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setNotificationsOpen(false);
        notificationButtonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notificationsOpen]);

  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [mobileNavOpen]);

  const handleMarkRead = async (id) => {
    setNotificationActionError("");
    try {
      await markRead(id);
    } catch (requestError) {
      setNotificationActionError(requestError.response?.data?.message || "Unable to update this notification.");
    }
  };
  const handleMarkAllRead = async () => {
    setNotificationActionError("");
    try {
      await markAllRead();
    } catch (requestError) {
      setNotificationActionError(requestError.response?.data?.message || "Unable to mark notifications as read.");
    }
  };
  const toggleNavigation = () => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      const nextCollapsed = !sidebarCollapsed;
      setSidebarCollapsed(nextCollapsed);
      const shell = document.querySelector(".property-admin-shell");
      shell?.classList.toggle("property-sidebar-collapsed", nextCollapsed);
      shell?.querySelectorAll(":scope > aside nav button").forEach((button) => {
        const label = (button.getAttribute("aria-label") || button.textContent || "")
          .replace(/\s+/g, " ")
          .trim();
        if (!button.hasAttribute("aria-label") && label) button.setAttribute("aria-label", label);
        button.title = nextCollapsed ? label : "";
      });
      return;
    }
    setMobileNavOpen((open) => !open);
  };

  return (
    <>
    <header className="sticky top-0 z-30 flex min-h-[76px] flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-blue-100/80 bg-white/90 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" onClick={toggleNavigation} className="rounded-xl p-2 text-slate-600 transition hover:bg-blue-50 hover:text-blue-800" aria-label={sidebarCollapsed ? "Expand Property Admin navigation" : "Toggle Property Admin navigation"} title={sidebarCollapsed ? "Expand navigation" : "Toggle navigation"} aria-expanded={window.matchMedia("(min-width: 1024px)").matches ? !sidebarCollapsed : mobileNavOpen}>
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="hidden text-[10px] font-extrabold uppercase tracking-[0.18em] text-blue-700 sm:block">Operations Control Center</p>
          <h1 className="truncate text-lg font-black tracking-tight text-slate-950 sm:text-xl">{title}</h1>
          <p className="truncate text-[11px] text-slate-500">Welcome back, {displayName}!</p>
        </div>
      </div>
      <div className="order-3 w-full xl:order-none xl:min-w-[220px] xl:flex-1">
        <PropertyAdminSearch onNavigate={onNavigate} requests={recentRequests} />
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div className="hidden sm:block"><RequesterHeaderClock /></div>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("property-admin:refresh-section"))}
          aria-label="Refresh current section and data"
          title="Refresh current section and data"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-emerald-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 sm:h-12 sm:w-12"
        >
          <RefreshCw className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>
        <div className="relative" ref={notificationMenuRef}>
          <button
            type="button"
            ref={notificationButtonRef}
            onClick={() => setNotificationsOpen((current) => !current)}
            aria-expanded={notificationsOpen}
            aria-haspopup="dialog"
            aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 sm:h-12 sm:w-12"
          >
            <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
            {unreadCount > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-500 px-1.5 py-0.5 text-center text-[9px] font-black leading-none text-white">{unreadCount > 99 ? "99+" : unreadCount}</span>}
          </button>
          {notificationsOpen && (
            <section role="dialog" aria-label="Recent notifications" className="absolute right-0 top-full z-50 mt-3 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/15">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Notifications</h2>
                  <p className="mt-0.5 text-[10px] text-slate-500">{unreadCount} unread from your account</p>
                </div>
                {unreadCount > 0 && <button type="button" onClick={handleMarkAllRead} className="rounded-lg px-2 py-1.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-50">Mark all read</button>}
              </div>
              {(notificationsError || notificationActionError) && (
                <div role="alert" className="m-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] font-semibold text-rose-800">
                  {notificationActionError || notificationsError?.response?.data?.message || "Notifications could not be loaded."}
                  {notificationsError && <button type="button" onClick={handleRefreshNotifications} className="ml-2 underline">Retry</button>}
                </div>
              )}
              <div className="max-h-[min(24rem,60vh)] overflow-y-auto p-2">
                {notificationsLoading ? (
                  <div className="space-y-2 p-2" role="status" aria-label="Loading notifications">
                    {[0, 1, 2].map((row) => <div key={row} className="h-14 animate-pulse rounded-xl bg-slate-100" />)}
                  </div>
                ) : notifications.length ? (
                  notifications.slice(0, 5).map((notification) => (
                    <article key={notification._id} className={`rounded-xl px-3 py-2.5 ${notification.read ? "hover:bg-slate-50" : "bg-emerald-50/70 hover:bg-emerald-50"}`}>
                      <div className="flex items-start gap-2">
                        {!notification.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-label="Unread" />}
                        <button type="button" onClick={() => onNavigate?.("Notifications")} className="min-w-0 flex-1 text-left">
                          <span className="block truncate text-xs font-bold text-slate-800">{notification.title || "Notification"}</span>
                          <span className="mt-0.5 line-clamp-2 block text-[10px] leading-4 text-slate-600">{notification.message || "Open notifications to view details."}</span>
                          {notification.createdAt && <time dateTime={notification.createdAt} className="mt-1 block text-[9px] text-slate-400">{new Date(notification.createdAt).toLocaleString(language === "am" ? "am-ET" : "en-ET")}</time>}
                        </button>
                        {!notification.read && <button type="button" onClick={() => handleMarkRead(notification._id)} aria-label={`Mark ${notification.title || "notification"} as read`} title="Mark as read" className="rounded-lg p-1.5 text-emerald-700 hover:bg-white"><Check className="h-3.5 w-3.5" /></button>}
                      </div>
                    </article>
                  ))
                ) : notificationsError ? null : (
                  <div className="px-4 py-8 text-center">
                    <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><Bell className="h-4 w-4" /></span>
                    <p className="mt-2 text-xs font-bold text-slate-700">You’re all caught up</p>
                    <p className="mt-1 text-[10px] text-slate-500">New account notifications will appear here.</p>
                  </div>
                )}
              </div>
              <div className="border-t border-slate-100 p-2">
                <button type="button" onClick={() => onNavigate?.("Notifications")} className="w-full rounded-lg px-3 py-2 text-center text-xs font-bold text-emerald-700 hover:bg-emerald-50">View all notifications</button>
              </div>
            </section>
          )}
        </div>
        <PropertyAdminAccountMenu displayName={displayName} unreadCount={unreadCount} activeView={title} onNavigate={onNavigate} />
      </div>
    </header>
    {mobileNavOpen && (
      <div className="fixed inset-0 z-50 bg-slate-950/40 lg:hidden" role="presentation" onClick={() => setMobileNavOpen(false)}>
        <aside className="property-admin-sidebar flex h-full w-72 flex-col p-4 text-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
          <div className="mb-2 flex items-center justify-between border-b border-white/15 pb-3">
            <span className="text-sm font-black">Property Admin</span>
            <button type="button" onClick={() => setMobileNavOpen(false)} className="rounded-lg p-2 hover:bg-white/10" aria-label="Close navigation"><X className="h-5 w-5" /></button>
          </div>
          <PropertyAdminNav active={title === "System Settings" ? "Settings" : title} totals={{ approved: 0 }} onNavigate={(label) => { setMobileNavOpen(false); onNavigate(label); }} compact />
        </aside>
      </div>
    )}
    </>
  );
}

function StatCard({ title, value, subtitle, icon: Icon, tone }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className={`text-xs font-bold ${tone}`}>{title}</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{value}</p>
          <p className="mt-2 text-[11px] text-slate-600">{subtitle}</p>
        </div>
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${tone.replace("text-", "bg-").replace("600", "100")} ${tone}`}
        >
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}
function Status({ value }) {
  const normalized = String(value || "").toLowerCase();
  const tone = normalized.includes("reject") || normalized.includes("cancel")
    ? "bg-rose-100 text-rose-700"
    : ["approved", "authorized", "assigned", "issued", "completed"].some((status) => normalized.includes(status))
      ? "bg-emerald-100 text-emerald-700"
      : "bg-amber-100 text-amber-700";
  return (
    <span className={`rounded-md px-2.5 py-1.5 text-xs font-bold ${tone}`}>
      {value}
    </span>
  );
}

const formatRequestStatus = (status) => {
  const rawStatus = String(status || "Unknown");
  const normalized = rawStatus.trim().toLowerCase().replace(/[\s-]+/g, "_");
  const labels = {
    pending_head_approval: "Pending Head Approval",
    approved_head: "Approved by Head",
    authorized: "Authorized",
    assigned: "Assigned",
    ready_for_issue: "Ready for Issue",
    partially_issued: "Partially Issued",
    issued: "Issued",
    transaction_recorded: "Transaction Recorded",
    completed: "Completed",
    head_rejected: "Rejected by Head",
    rejected_by_head: "Rejected by Head",
    rejected_by_property_admin: "Rejected by Property Admin",
    cancelled: "Cancelled",
    canceled: "Cancelled",
  };
  return labels[normalized] || rawStatus.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
};
function Donut() {
  return (
    <div className="flex items-center gap-5">
      <div
        className="relative h-28 w-28 shrink-0 rounded-full"
        style={{
          background:
            "conic-gradient(#2f9e52 0 60%, #f59e0b 60% 80%, #dc3545 80% 100%)",
        }}
      >
        <div className="absolute inset-7 flex flex-col items-center justify-center rounded-full bg-white">
          <strong className="text-xl">30</strong>
          <span className="text-[10px] text-slate-500">Total</span>
        </div>
      </div>
      <div className="space-y-2 text-[10px]">
        <p>
          <i className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-600" />
          Authorized <b className="ml-2">18 (60%)</b>
        </p>
        <p>
          <i className="mr-2 inline-block h-2 w-2 rounded-full bg-amber-500" />
          Pending <b className="ml-2">6 (20%)</b>
        </p>
        <p>
          <i className="mr-2 inline-block h-2 w-2 rounded-full bg-red-600" />
          Rejected <b className="ml-2">6 (20%)</b>
        </p>
      </div>
    </div>
  );
}
function Trend() {
  return (
    <div>
      <svg viewBox="0 0 300 140" className="h-40 w-full">
        {[20, 50, 80, 110].map((y) => (
          <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="#e2e8f0" />
        ))}
        {[
          ["#2f9e52", "7 10 14 16 18"],
          ["#2563eb", "4 6 8 9 10"],
          ["#f59e0b", "2 3 3 4 5"],
        ].map(([color, values]) => {
          const points = values
            .split(" ")
            .map(
              (value, index) =>
                `${index * 70 + 8},${125 - Number(value) * 5.5}`,
            )
            .join(" ");
          return (
            <g key={color}>
              <polyline
                points={points}
                fill="none"
                stroke={color}
                strokeWidth="2.5"
              />
              {points.split(" ").map((point) => {
                const [x, y] = point.split(",");
                return <circle key={point} cx={x} cy={y} r="3" fill={color} />;
              })}
            </g>
          );
        })}
      </svg>
      <div className="flex justify-around text-[10px] text-slate-500">
        {[1, 2, 3, 4, 5].map((week) => (
          <span key={week}>Week {week}</span>
        ))}
      </div>
      <div className="mt-3 flex justify-center gap-4 text-[10px]">
        <span>
          <i className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-700" />
          Approved
        </span>
        <span>
          <i className="mr-1 inline-block h-2 w-2 rounded-full bg-blue-600" />
          Authorized
        </span>
        <span>
          <i className="mr-1 inline-block h-2 w-2 rounded-full bg-orange-500" />
          Assigned
        </span>
      </div>
    </div>
  );
}

function PropertyAdminApprovedView({ onNavigate }) {
  const [requests, setRequests] = useState([]);
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("All Departments");
    const [category, setCategory] = useState("All Categories");
  const [dateRange, setDateRange] = useState("All Dates");
  const [page, setPage] = useState(1);
  const pageSize = 5;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [notice, setNotice] = useState("");
  const loadRequests = async () => {
    setLoading(true);
    try {
      const response = await requestService.getPropertyAdminQueue();
      setRequests(response.data.data || []);
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load approved requests.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    queueMicrotask(() => { void loadRequests(); });
  }, []);
  const matchesDateRange = (request, range) => {
    if (range === "All Dates") return true;
    const requestDate = new Date(request.updatedAt || request.requestDate || request.createdAt);
    if (Number.isNaN(requestDate.getTime())) return false;
    const now = new Date();
    if (range === "Today") return requestDate.toDateString() === now.toDateString();
    if (range === "This Week") return now - requestDate >= 0 && now - requestDate <= 7 * 24 * 60 * 60 * 1000;
    if (range === "This Month") return requestDate.getMonth() === now.getMonth() && requestDate.getFullYear() === now.getFullYear();
    return true;
  };
  const visibleRequests = requests.filter((request) =>
        `${request.requestId} ${request.requester?.name || ""} ${request.department || ""} ${request.items?.map((line) => line.item?.name).join(" ") || ""}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  ).filter((request) => department === "All Departments" || request.department === department)
    .filter((request) => category === "All Categories" || request.items?.some((line) => line.item?.materialType === category))
    .filter((request) => matchesDateRange(request, dateRange));
  const approvedLines = requests.flatMap((request) => request.items || []);
  const approvedQuantity = approvedLines.reduce((sum, line) => sum + Number(line.approvedQuantity || 0), 0);
  const approvedValue = approvedLines.reduce((sum, line) => sum + Number(line.approvedQuantity || 0) * Number(line.item?.unitCost || 0), 0);
  const datedRequests = requests.filter((request) => request.updatedAt && request.createdAt);
  const averageApprovalDays = datedRequests.length ? datedRequests.reduce((sum, request) => sum + Math.max(0, new Date(request.updatedAt) - new Date(request.createdAt)) / 86400000, 0) / datedRequests.length : 0;
  const countByDateRange = (range) => requests.filter((request) => matchesDateRange(request, range)).length;
  const pageCount = Math.max(1, Math.ceil(visibleRequests.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pagedRequests = visibleRequests.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const action = (message) => setNotice(`Smart approvals: ${message}`);
  const exportRequests = () => {
    const rows = visibleRequests.map((request) => [request.requestId, request.requester?.name, request.department, request.status, request.quantitySummary?.approvedQuantity || 0, request.updatedAt || request.createdAt]);
    const csv = [["Request ID", "Requester", "Department", "Status", "Approved Quantity", "Updated"], ...rows]
      .map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "approved-requests.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="w-full max-w-none space-y-5 p-5 lg:p-8">
      <div>
        <p className="text-xs font-bold text-emerald-700">
          Dashboard <span className="px-1 text-slate-400">›</span> Approved
          Requests
        </p>
        <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">
          Approved Requests
        </h2>
        <p className="mt-1 text-[11px] text-slate-500">
          Review approved material requests and track the next authorization
          step.
        </p>
      </div>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Approved Requests"
          value={requests.length}
          subtitle="This Month"
          icon={CheckCircle2}
          tone="text-emerald-600"
        />
        <StatCard
          title="Total Items Approved"
          value={approvedLines.length}
          subtitle="This Month"
          icon={Package}
          tone="text-blue-600"
        />
        <StatCard
          title="Total Quantity"
          value={approvedQuantity.toLocaleString()}
          subtitle="This Month"
          icon={ClipboardCheck}
          tone="text-purple-600"
        />
        <StatCard
          title="Total Value (ETB)"
          value={approvedValue.toLocaleString()}
          subtitle="This Month"
          icon={Download}
          tone="text-amber-600"
        />
        <StatCard
          title="Avg. Approval Time"
          value={`${averageApprovalDays.toFixed(1)} Days`}
          subtitle="This Month"
          icon={CalendarDays}
          tone="text-cyan-600"
        />
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1.2fr_auto] items-end">
          <label className="text-[10px] font-bold">
            Search requests
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by request ID, item or department..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px] outline-none focus:border-emerald-500"
            />
          </label>
          <label className="text-[10px] font-bold">
            Department
            <select value={department} onChange={(event) => setDepartment(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>All Departments</option>
              {DEPARTMENTS.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Item Category
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>All Categories</option>
              <option>Office Supplies</option>
              <option>Stationery</option>
              <option>IT Supplies</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Date Range
            <select value={dateRange} onChange={(event) => setDateRange(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>All Dates</option>
              <option>Today</option>
              <option>This Week</option>
              <option>This Month</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() =>
              action(`${visibleRequests.length} approved requests shown.`)
            }
            className="rounded-lg bg-[#6b250f] px-4 py-2 text-[11px] font-bold text-white"
          >
            Filter
          </button>
        </div>
      </section>
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div className="flex gap-5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => { setDateRange("All Dates"); setPage(1); }}
                className={`border-b-2 pb-2 ${dateRange === "All Dates" ? "border-orange-600 text-orange-700" : "border-transparent text-slate-500"}`}
              >
                All Approved ({countByDateRange("All Dates")})
              </button>
              <button
                type="button"
                onClick={() => { setDateRange("Today"); setPage(1); }}
                className={`border-b-2 pb-2 ${dateRange === "Today" ? "border-orange-600 text-orange-700" : "border-transparent text-slate-500"}`}
              >
                Today ({countByDateRange("Today")})
              </button>
              <button
                type="button"
                onClick={() => { setDateRange("This Week"); setPage(1); }}
                className={`border-b-2 pb-2 ${dateRange === "This Week" ? "border-orange-600 text-orange-700" : "border-transparent text-slate-500"}`}
              >
                This Week ({countByDateRange("This Week")})
              </button>
              <button
                type="button"
                onClick={() => { setDateRange("This Month"); setPage(1); }}
                className={`border-b-2 pb-2 ${dateRange === "This Month" ? "border-orange-600 text-orange-700" : "border-transparent text-slate-500"}`}
              >
                This Month ({countByDateRange("This Month")})
              </button>
            </div>
            <button
              type="button"
              onClick={exportRequests}
              className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600"
            >
              Export
            </button>
          </div>
          <table className="w-full min-w-[950px] text-left text-xs">
            <thead className="bg-slate-50">
              <tr>
                {[
                  "Request ID",
                  "Requested By",
                  "Department",
                  "Item",
                  "Qty",
                  "Approved By",
                  "Approved Date",
                  "Status",
                  "Action",
                ].map((heading) => (
                  <th key={heading} className="px-3 py-3 font-bold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan="9" className="px-3 py-8 text-center text-slate-500">Loading approved requests...</td></tr> : error ? <tr><td colSpan="9" className="px-3 py-8 text-center text-red-600">{error}</td></tr> : pagedRequests.map((request) => (
                <tr key={request._id} className="border-t border-slate-100">
                  <td className="px-3 py-3 font-semibold">{request.requestId}</td>
                  <td className="px-3 py-3">{request.requester?.name || "Unknown"}</td>
                  <td className="px-3 py-3">{request.department}</td>
                  <td className="px-3 py-3 font-semibold">{request.items?.map((line) => line.item?.name).filter(Boolean).join(", ") || "Material request"}</td>
                  <td className="px-3 py-3">{request.items?.reduce((total, line) => total + Number(line.approvedQuantity || line.requestedQuantity || 0), 0)}</td>
                  <td className="px-3 py-3">
                    Head approval
                    <span className="block text-[9px] text-slate-500">
                      (Property Admin)
                    </span>
                  </td>
                  <td className="px-3 py-3">{new Date(request.updatedAt || request.requestDate).toLocaleString()}</td>
                  <td className="px-3 py-3">
                    <span className="rounded bg-emerald-50 px-2 py-1 text-[9px] font-bold text-emerald-700">
                      {request.status}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => setSelectedRequest(request)}
                      className="rounded border border-slate-200 p-1.5 text-slate-600"
                      aria-label={`View ${request.requestId}`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">
            <span>Showing {visibleRequests.length ? (currentPage - 1) * pageSize + 1 : 0}-{Math.min(currentPage * pageSize, visibleRequests.length)} of {visibleRequests.length} approved requests</span>
            <div className="flex items-center gap-2"><button type="button" disabled={currentPage === 1} onClick={() => setPage((value) => value - 1)} className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40">Previous</button><span>Page {currentPage} of {pageCount}</span><button type="button" disabled={currentPage === pageCount} onClick={() => setPage((value) => value + 1)} className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40">Next</button></div>
          </div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">
              Approval Trend (This Month)
            </h3>
            <svg viewBox="0 0 260 150" className="mt-3 h-36 w-full">
              <polyline
                points="5,125 50,105 95,110 140,80 185,90 225,55 255,40"
                fill="none"
                stroke="#2f9e52"
                strokeWidth="3"
              />
              <polyline
                points="5,125 50,105 95,110 140,80 185,90 225,55 255,40 255,145 5,145"
                fill="#dcfce7"
                opacity="0.8"
              />
              {[5, 50, 95, 140, 185, 225, 255].map((x, index) => (
                <circle
                  key={x}
                  cx={x}
                  cy={[125, 105, 110, 80, 90, 55, 40][index]}
                  r="4"
                  fill="#2f9e52"
                />
              ))}
            </svg>
            <div className="flex justify-around text-[9px] text-slate-500">
              {["May 1", "May 3", "May 5", "May 7", "May 9", "May 11"].map(
                (date) => (
                  <span key={date}>{date}</span>
                ),
              )}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Top Approved Items</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-[10px]">
              {[
                "A4 Paper (ream)",
                "Blue Pen (pcs)",
                "Stapler Pin (24/6)",
                "File Folder (pcs)",
                "Toner Cartridge",
              ].map((item, index) => (
                <li key={item} className="flex justify-between">
                  <span>{item}</span>
                  <b>{[28, 45, 20, 18, 8][index]}</b>
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => action("all approved items opened.")}
              className="mt-3 w-full text-[10px] font-bold text-emerald-700"
            >
              View All Items
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Approved by Category</h3>
            <div
              className="mx-auto mt-3 h-24 w-24 rounded-full"
              style={{
                background:
                  "conic-gradient(#6b250f 0 60%, #f59e0b 60% 80%, #9333ea 80% 95%, #2f9e52 95% 100%)",
              }}
            >
              <div className="flex h-full items-center justify-center p-5">
                <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
                  <b>18</b>
                  <span className="text-[8px] text-slate-500">Total Items</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => action("category report opened.")}
              className="mt-3 w-full text-[10px] font-bold text-emerald-700"
            >
              View Category Report
            </button>
          </div>
        </aside>
      </section>
      {notice && (
        <p
          className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700"
          role="status"
        >
          {notice}
        </p>
      )}
      {selectedRequest && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-label="Approved request details">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold text-emerald-700">Approved request</p><h3 className="mt-1 text-lg font-extrabold">{selectedRequest.requestId}</h3></div><button type="button" onClick={() => setSelectedRequest(null)} aria-label="Close details" className="rounded p-1 hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs"><div><dt className="text-slate-500">Requested by</dt><dd className="font-semibold">{selectedRequest.requester?.name || "Unknown"}</dd></div><div><dt className="text-slate-500">Department</dt><dd className="font-semibold">{selectedRequest.department}</dd></div><div className="col-span-2"><dt className="text-slate-500">Materials</dt><dd className="font-semibold">{selectedRequest.items?.map((line) => `${line.item?.name || "Material"} (${line.approvedQuantity || line.requestedQuantity})`).join(", ")}</dd></div></dl>
            <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setSelectedRequest(null)} className="rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600">Close</button><button type="button" onClick={() => { setSelectedRequest(null); onNavigate("Authorize Requests"); }} className="rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white">Open authorization</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

function LegacyPropertyAdminLocationsView() {
  const [locations, setLocations] = useState([
    [
      "LOC-001",
      "Main Warehouse",
      "Warehouse",
      "Bahir Dar University Campus",
      "Bahir Dar",
      "Active",
    ],
    [
      "LOC-002",
      "North Campus Store",
      "Store",
      "North Campus Area",
      "Bahir Dar",
      "Active",
    ],
    [
      "LOC-003",
      "South Campus Store",
      "Store",
      "South Campus Area",
      "Bahir Dar",
      "Active",
    ],
    [
      "LOC-004",
      "Engineering Store",
      "Store",
      "Engineering Building",
      "Bahir Dar",
      "Active",
    ],
    [
      "LOC-005",
      "Science Faculty Store",
      "Store",
      "Science Faculty Area",
      "Bahir Dar",
      "Active",
    ],
    [
      "LOC-006",
      "Administration Store",
      "Store",
      "Admin Building",
      "Bahir Dar",
      "Active",
    ],
    [
      "LOC-007",
      "Sports Complex Store",
      "Store",
      "Sports Complex Area",
      "Bahir Dar",
      "Inactive",
    ],
    [
      "LOC-008",
      "Library Store",
      "Store",
      "Central Library",
      "Bahir Dar",
      "Active",
    ],
    [
      "LOC-009",
      "Medical Center Store",
      "Store",
      "Health Center Building",
      "Bahir Dar",
      "Inactive",
    ],
    [
      "LOC-010",
      "Dormitory Store",
      "Store",
      "Student Dormitory Area",
      "Bahir Dar",
      "Active",
    ],
  ]);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [page, setPage] = useState(1);
  const filteredLocations = locations.filter((location) =>
    location.slice(0, 5).join(" ").toLowerCase().includes(query.toLowerCase()),
  );
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filteredLocations.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleLocations = filteredLocations.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const removeLocation = (code) => {
    setLocations((current) =>
      current.filter((location) => location[0] !== code),
    );
    setNotice(`${code} removed from the visible location list.`);
  };
  const action = (message) => setNotice(`Smart locations: ${message}`);
  return (
    <div className="w-full max-w-none space-y-5 p-5 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-emerald-700">
            Dashboard <span className="px-1 text-slate-400">›</span> Locations
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">
            Locations
          </h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Manage store locations and their operational details.
          </p>
        </div>
        <div className="flex gap-2">
          <label className="relative">
            <span className="sr-only">Search locations</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search locations..."
              className="w-56 rounded-lg border border-slate-200 px-3 py-2 text-[11px] outline-none focus:border-emerald-500"
            />
          </label>
          <button
            type="button"
            onClick={() => action("new location form opened.")}
            className="rounded-lg bg-emerald-700 px-4 py-2 text-[11px] font-bold text-white"
          >
            + Add Location
          </button>
        </div>
      </div>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Locations"
          value="12"
          subtitle="All Store Locations"
          icon={Warehouse}
          tone="text-emerald-600"
        />
        <StatCard
          title="Active Locations"
          value="10"
          subtitle="Currently Active"
          icon={CheckCircle2}
          tone="text-blue-600"
        />
        <StatCard
          title="Inactive Locations"
          value="2"
          subtitle="Currently Inactive"
          icon={Package}
          tone="text-amber-600"
        />
        <StatCard
          title="Main Warehouse"
          value="1"
          subtitle="Primary Location"
          icon={LayoutDashboard}
          tone="text-purple-600"
        />
      </section>
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between p-4">
            <h3 className="text-sm font-extrabold">All Locations</h3>
            <button
              type="button"
              onClick={() => action("locations exported to Excel.")}
              className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600"
            >
              Export
            </button>
          </div>
          <table className="w-full min-w-[850px] text-left text-[10px]">
            <thead className="bg-slate-50">
              <tr>
                {[
                  "#",
                  "Location Code",
                  "Location Name",
                  "Type",
                  "Address",
                  "City",
                  "Status",
                  "Actions",
                ].map((heading) => (
                  <th key={heading} className="px-3 py-3 font-bold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleLocations.map((location, index) => (
                <tr key={location[0]} className="border-t border-slate-100">
                  <td className="px-3 py-3">{index + 1}</td>
                  <td className="px-3 py-3 font-semibold">{location[0]}</td>
                  <td className="px-3 py-3 font-semibold">{location[1]}</td>
                  <td className="px-3 py-3">
                    <span className="rounded bg-blue-50 px-2 py-1 text-[9px] font-bold text-blue-700">
                      {location[2]}
                    </span>
                  </td>
                  <td className="px-3 py-3">{location[3]}</td>
                  <td className="px-3 py-3">{location[4]}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded px-2 py-1 text-[9px] font-bold ${location[5] === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}
                    >
                      {location[5]}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <span className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => action(`${location[1]} details opened.`)}
                        className="rounded border border-slate-200 p-1.5 text-slate-600"
                        aria-label={`View ${location[1]}`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          action(`${location[1]} edit form opened.`)
                        }
                        className="rounded border border-blue-200 p-1.5 text-blue-700"
                        aria-label={`Edit ${location[1]}`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeLocation(location[0])}
                        className="rounded border border-red-200 p-1.5 text-red-600"
                        aria-label={`Delete ${location[1]}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <DashboardPagination page={currentPage} pageCount={pageCount} total={filteredLocations.length} pageSize={pageSize} onPageChange={setPage} />
        </div>
        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Location Summary</h3>
            <div
              className="mx-auto mt-4 h-28 w-28 rounded-full"
              style={{
                background: "conic-gradient(#2f9e52 0 83%, #f59e0b 83% 100%)",
              }}
            >
              <div className="flex h-full items-center justify-center p-6">
                <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
                  <b className="text-xl">12</b>
                  <span className="text-[9px] text-slate-500">Total</span>
                </div>
              </div>
            </div>
            <div className="mt-3 space-y-2 text-[10px]">
              <p>
                Active <b className="float-right">10 (83.3%)</b>
              </p>
              <p>
                Inactive <b className="float-right">2 (16.7%)</b>
              </p>
              <p>
                Total <b className="float-right">12 (100%)</b>
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Quick Actions</h3>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => action("new location form opened.")}
                className="w-full rounded-lg bg-emerald-50 px-3 py-2 text-left text-[10px] font-bold text-emerald-700"
              >
                Add New Location
              </button>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="w-full rounded-lg bg-blue-50 px-3 py-2 text-left text-[10px] font-bold text-blue-700"
              >
                View All Locations
              </button>
              <button
                type="button"
                onClick={() => action("location report opened.")}
                className="w-full rounded-lg bg-purple-50 px-3 py-2 text-left text-[10px] font-bold text-purple-700"
              >
                Location Report
              </button>
              <button
                type="button"
                onClick={() => action("locations exported to Excel.")}
                className="w-full rounded-lg bg-cyan-50 px-3 py-2 text-left text-[10px] font-bold text-cyan-700"
              >
                Export Locations
              </button>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Recent Activity</h3>
            <div className="mt-3 space-y-3 text-[10px]">
              <p>
                <i className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-600" />
                New location “Engineering Store” added
              </p>
              <p>
                <i className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-600" />
                “Sports Complex Store” updated
              </p>
              <p>
                <i className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-600" />
                “Library Store” status changed
              </p>
            </div>
            <button
              type="button"
              onClick={() => action("all location activity opened.")}
              className="mt-3 text-[10px] font-bold text-emerald-700"
            >
              View all activity →
            </button>
          </div>
        </aside>
      </section>
      {notice && (
        <p
          className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700"
          role="status"
        >
          {notice}
        </p>
      )}
    </div>
  );
}

void LegacyPropertyAdminLocationsView;

function PropertyAdminLocationsView() {
  return <MasterDataManagementView kind="locations" />;
}
void PropertyAdminLocationsView;

function LegacyPropertyAdminAuditView() {
  const [query, setQuery] = useState("");
  const [module, setModule] = useState("All Modules");
  const [actionType, setActionType] = useState("All Actions");
  const [notice, setNotice] = useState("");
  const [liveActivities] = useState([]);
  const [auditLoading] = useState(true);
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotal] = useState(0);
  const auditPageSize = 10;
  const activities = [
    [
      "11 May 2025, 10:25 AM",
      "Eyob Teshome",
      "Property Administrator",
      "Authorize Requests",
      "AUTHORIZE",
      "Authorized request REQ-2025-0012",
      "192.168.1.10",
      "Success",
    ],
    [
      "11 May 2025, 10:15 AM",
      "Mekonnen Alemu",
      "Storekeeper",
      "Inventory",
      "UPDATE",
      'Updated stock for item "A4 Paper"',
      "192.168.1.22",
      "Success",
    ],
    [
      "11 May 2025, 09:48 AM",
      "Selam Tesfaye",
      "Clerk",
      "Transactions",
      "CREATE",
      "Recorded transaction TRX-2025-0034",
      "192.168.1.25",
      "Success",
    ],
    [
      "11 May 2025, 09:30 AM",
      "Eyob Teshome",
      "Property Administrator",
      "Users",
      "UPDATE",
      'Updated user "Mekonnen Alemu" role',
      "192.168.1.10",
      "Success",
    ],
    [
      "10 May 2025, 04:22 PM",
      "Mekonnen Alemu",
      "Storekeeper",
      "Items",
      "CREATE",
      'Added new item "Stapler Pin"',
      "192.168.1.22",
      "Success",
    ],
    [
      "10 May 2025, 03:55 PM",
      "Eyob Teshome",
      "Property Administrator",
      "Locations",
      "UPDATE",
      'Updated location "North Campus Store"',
      "192.168.1.10",
      "Success",
    ],
    [
      "10 May 2025, 03:20 PM",
      "Selam Tesfaye",
      "Clerk",
      "Documents",
      "UPLOAD",
      "Uploaded document for REQ-2025-0011",
      "192.168.1.25",
      "Success",
    ],
    [
      "10 May 2025, 02:10 PM",
      "Mekonnen Alemu",
      "Storekeeper",
      "Inventory",
      "DELETE",
      'Deleted item "Old Toner Cartridge"',
      "192.168.1.22",
      "Critical",
    ],
    [
      "09 May 2025, 05:05 PM",
      "Eyob Teshome",
      "Property Administrator",
      "System Settings",
      "UPDATE",
      'Updated system setting "Reorder Level"',
      "192.168.1.10",
      "Success",
    ],
    [
      "09 May 2025, 04:45 PM",
      "Selam Tesfaye",
      "Clerk",
      "Reports",
      "GENERATE",
      "Generated inventory report",
      "192.168.1.25",
      "Success",
    ],
  ];
  const visibleActivities = (liveActivities.length ? liveActivities : activities).filter(
    (activity) =>
      `${activity[1]} ${activity[3]} ${activity[5]}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (module === "All Modules" || activity[3] === module) &&
      (actionType === "All Actions" || activity[4] === actionType),
  );
  const action = (message) => setNotice(`Smart audit: ${message}`);
  return (
    <div className="mx-auto max-w-[1180px] space-y-5 p-5 lg:p-8">
      <div>
        <p className="text-xs font-bold text-emerald-700">
          Dashboard <span className="px-1 text-slate-400">›</span> Audit Logs
        </p>
        <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">
          Audit Logs
        </h2>
        <p className="mt-1 text-[11px] text-slate-500">
          Track and review all system activities and changes.
        </p>
      </div>
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr_auto] items-end">
          <label className="text-[10px] font-bold">
            Search audit logs
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search user, module, or description..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px] outline-none focus:border-emerald-500"
            />
          </label>
          <label className="text-[10px] font-bold">
            User / Role
            <select className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>All Users</option>
              <option>Eyob Teshome</option>
              <option>Mekonnen Alemu</option>
              <option>Selam Tesfaye</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Module
            <select
              value={module}
              onChange={(event) => setModule(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"
            >
              <option>All Modules</option>
              <option>Inventory</option>
              <option>Users</option>
              <option>Locations</option>
              <option>Reports</option>
              <option>Transactions</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Action
            <select
              value={actionType}
              onChange={(event) => setActionType(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"
            >
              <option>All Actions</option>
              <option>AUTHORIZE</option>
              <option>UPDATE</option>
              <option>CREATE</option>
              <option>DELETE</option>
              <option>GENERATE</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() =>
              action(`${visibleActivities.length} audit activities found.`)
            }
            className="rounded-lg bg-emerald-700 px-4 py-2 text-[11px] font-bold text-white"
          >
            Search
          </button>
        </div>
      </section>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Activities"
          value="1,248"
          subtitle="This Period"
          icon={FileSpreadsheet}
          tone="text-emerald-600"
        />
        <StatCard
          title="Users Involved"
          value="18"
          subtitle="This Period"
          icon={Users}
          tone="text-blue-600"
        />
        <StatCard
          title="Modules"
          value="12"
          subtitle="This Period"
          icon={Package}
          tone="text-purple-600"
        />
        <StatCard
          title="Critical Activities"
          value="23"
          subtitle="This Period"
          icon={ShieldAlert}
          tone="text-amber-600"
        />
        <StatCard
          title="Successful Actions"
          value="1,225"
          subtitle="This Period"
          icon={CheckCircle2}
          tone="text-emerald-600"
        />
      </section>
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between p-4">
            <h3 className="text-sm font-extrabold">Audit Log List</h3>
            <button
              type="button"
              onClick={() => action("audit logs exported successfully.")}
              className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600"
            >
              Export
            </button>
          </div>
          <table className="w-full min-w-[1120px] text-left text-[10px]">
            <thead className="bg-slate-50">
              <tr>
                {[
                  "#",
                  "Date & Time",
                  "User",
                  "Role",
                  "Module",
                  "Action",
                  "Description",
                  "IP Address",
                  "Status",
                ].map((heading) => (
                  <th key={heading} className="px-3 py-3 font-bold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {auditLoading ? <tr><td colSpan="9" className="px-3 py-8 text-center text-slate-500">Loading audit logs...</td></tr> : visibleActivities.map((activity, index) => (
                <tr
                  key={`${activity[0]}-${activity[1]}`}
                  className="border-t border-slate-100"
                >
                  <td className="px-3 py-3">{index + 1}</td>
                  <td className="px-3 py-3 whitespace-nowrap">{activity[0]}</td>
                  <td className="px-3 py-3 font-semibold">{activity[1]}</td>
                  <td className="px-3 py-3">{activity[2]}</td>
                  <td className="px-3 py-3">{activity[3]}</td>
                  <td className="px-3 py-3">
                    <span className="rounded bg-blue-50 px-2 py-1 text-[9px] font-bold text-blue-700">
                      {activity[4]}
                    </span>
                  </td>
                  <td className="px-3 py-3">{activity[5]}</td>
                  <td className="px-3 py-3">{activity[6]}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded px-2 py-1 text-[9px] font-bold ${activity[7] === "Critical" ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"}`}
                    >
                      {activity[7]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">
            <span>
              Showing {auditTotal ? (auditPage - 1) * auditPageSize + 1 : 0} to {Math.min(auditPage * auditPageSize, auditTotal)} of {auditTotal} activities
            </span>
            <div className="flex items-center gap-2"><button type="button" disabled={auditPage === 1 || auditLoading} onClick={() => setAuditPage((page) => page - 1)} className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40">Previous</button><span>Page {auditPage} of {Math.max(1, Math.ceil(auditTotal / auditPageSize))}</span><button type="button" disabled={auditPage >= Math.max(1, Math.ceil(auditTotal / auditPageSize)) || auditLoading} onClick={() => setAuditPage((page) => page + 1)} className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40">Next</button></div>
          </div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Activity by Module</h3>
            <div
              className="mx-auto mt-4 h-28 w-28 rounded-full"
              style={{
                background:
                  "conic-gradient(#2563eb 0 27%, #2f9e52 27% 50%, #f59e0b 50% 67%, #9333ea 67% 81%, #06b6d4 81% 92%, #94a3b8 92% 100%)",
              }}
            >
              <div className="flex h-full items-center justify-center p-6">
                <div className="flex h-full w-full items-center justify-center rounded-full bg-white">
                  <b className="text-lg">1,248</b>
                </div>
              </div>
            </div>
            <div className="mt-3 space-y-2 text-[10px]">
              <p>
                Inventory <b className="float-right">342 (27.4%)</b>
              </p>
              <p>
                Authorization <b className="float-right">298 (23.9%)</b>
              </p>
              <p>
                Transactions <b className="float-right">210 (16.8%)</b>
              </p>
              <p>
                Items <b className="float-right">168 (13.5%)</b>
              </p>
              <p>
                Users <b className="float-right">120 (9.6%)</b>
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Top Active Users</h3>
            <div className="mt-3 space-y-3 text-[10px]">
              {[
                ["Eyob Teshome", "324"],
                ["Mekonnen Alemu", "298"],
                ["Selam Tesfaye", "210"],
                ["Daniel Assefa", "98"],
                ["Hana Getachew", "76"],
              ].map(([name, count]) => (
                <div key={name}>
                  <div className="flex justify-between">
                    <span>{name}</span>
                    <b>{count}</b>
                  </div>
                  <div className="mt-1 h-1.5 rounded bg-slate-100">
                    <div
                      className="h-1.5 rounded bg-emerald-700"
                      style={{ width: `${Math.max(20, Number(count) / 3.5)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => action("all users opened.")}
              className="mt-3 text-[10px] font-bold text-emerald-700"
            >
              View all users →
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">
              Recent Critical Activities
            </h3>
            <div className="mt-3 space-y-3 text-[10px]">
              <p>
                <span className="mr-2 text-red-600">△</span>Item deleted: “Old
                Toner Cartridge”
              </p>
              <p>
                <span className="mr-2 text-red-600">△</span>Login failed for
                user “tesfaye.s”
              </p>
            </div>
            <button
              type="button"
              onClick={() => action("all critical activities opened.")}
              className="mt-3 text-[10px] font-bold text-emerald-700"
            >
              View all critical activities →
            </button>
          </div>
        </aside>
      </section>
      {notice && (
        <p
          className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700"
          role="status"
        >
          {notice}
        </p>
      )}
    </div>
  );
}

void LegacyPropertyAdminAuditView;

function PropertyAdminAuthorizeView() {
  const [requests, setRequests] = useState([
    [
      "REQ-2025-0012",
      "Abebe Kebede",
      "Procurement",
      "3 items",
      "ETB 24,500",
      "11 May 2025, 09:15 AM",
      "High",
      "Pending",
    ],
    [
      "REQ-2025-0011",
      "Selam Tesfaye",
      "Academic Affairs",
      "4 items",
      "ETB 45,800",
      "11 May 2025, 08:40 AM",
      "Medium",
      "Pending",
    ],
    [
      "REQ-2025-0010",
      "Yohannes A.",
      "IT Department",
      "2 items",
      "ETB 32,130",
      "10 May 2025, 04:30 PM",
      "High",
      "Pending",
    ],
    [
      "REQ-2025-0009",
      "Hana Getachew",
      "Library",
      "6 items",
      "ETB 18,700",
      "10 May 2025, 11:20 AM",
      "Low",
      "Pending",
    ],
    [
      "REQ-2025-0008",
      "Daniel Assefa",
      "Administration",
      "3 items",
      "ETB 4,300",
      "09 May 2025, 02:45 PM",
      "Low",
      "Pending",
    ],
  ]);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("Pending Authorization");
  const [notice, setNotice] = useState("");
  const visibleRequests = requests.filter(
    (request) =>
      `${request[0]} ${request[1]} ${request[2]}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (tab === "All Requests" || tab === "Pending Authorization"
        ? request[7] === "Pending"
        : request[7] === tab),
  );
  const updateRequest = (id, status) => {
    setRequests((current) =>
      current.map((request) =>
        request[0] === id ? [...request.slice(0, 7), status] : request,
      ),
    );
    setNotice(`${id} ${status.toLowerCase()} successfully.`);
  };
  const tone = (value) =>
    value === "High"
      ? "bg-red-50 text-red-600"
      : value === "Medium"
        ? "bg-amber-50 text-amber-700"
        : "bg-emerald-50 text-emerald-700";
  return (
    <div className="mx-auto max-w-[1180px] space-y-5 p-5 lg:p-8">
      <div>
        <p className="text-xs font-bold text-emerald-700">
          Dashboard <span className="px-1 text-slate-400">›</span> Authorize
          Requests
        </p>
        <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">
          Authorize Requests
        </h2>
        <p className="mt-1 text-[11px] text-slate-500">
          Review and authorize requests sent by Head.
        </p>
      </div>
      <div className="flex flex-wrap gap-5 border-b border-slate-200 text-[11px] font-bold">
        <button
          type="button"
          onClick={() => setTab("All Requests")}
          className={`pb-3 ${tab === "All Requests" ? "border-b-2 border-emerald-600 text-emerald-700" : "text-slate-500"}`}
        >
          All Requests{" "}
          <span className="ml-1 rounded bg-slate-100 px-1.5">14</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("Pending Authorization")}
          className={`pb-3 ${tab === "Pending Authorization" ? "border-b-2 border-emerald-600 text-emerald-700" : "text-slate-500"}`}
        >
          Pending Authorization{" "}
          <span className="ml-1 rounded bg-emerald-50 px-1.5 text-emerald-700">
            5
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab("Authorized")}
          className={`pb-3 ${tab === "Authorized" ? "border-b-2 border-emerald-600 text-emerald-700" : "text-slate-500"}`}
        >
          Authorized <span className="ml-1 rounded bg-slate-100 px-1.5">7</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("Returned / Rejected")}
          className={`pb-3 ${tab === "Returned / Rejected" ? "border-b-2 border-emerald-600 text-emerald-700" : "text-slate-500"}`}
        >
          Returned / Rejected{" "}
          <span className="ml-1 rounded bg-slate-100 px-1.5">2</span>
        </button>
      </div>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Pending Requests"
          value="5"
          subtitle="Waiting for action"
          icon={History}
          tone="text-amber-600"
        />
        <StatCard
          title="Authorized (This Month)"
          value="18"
          subtitle="Total requests authorized"
          icon={CheckCircle2}
          tone="text-emerald-600"
        />
        <StatCard
          title="Returned / Rejected"
          value="2"
          subtitle="Sent back for corrections"
          icon={ShieldAlert}
          tone="text-red-600"
        />
        <StatCard
          title="Total Amount (Pending)"
          value="ETB 125,430"
          subtitle="Total estimated value"
          icon={Download}
          tone="text-blue-600"
        />
        <StatCard
          title="Items (Pending)"
          value="312"
          subtitle="Total items requested"
          icon={Package}
          tone="text-purple-600"
        />
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1.2fr_1.5fr_auto] items-end">
          <label className="text-[10px] font-bold">
            Request Type
            <select className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>All Types</option>
              <option>Material Request</option>
              <option>Urgent Request</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Department
            <select className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>All Departments</option>
              {DEPARTMENTS.map((department) => <option key={department}>{department}</option>)}
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Date Range
            <input
              type="text"
              defaultValue="May 04, 2025 - May 11, 2025"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px]"
            />
          </label>
          <label className="text-[10px] font-bold">
            Search requests
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by request ID, item or requested by..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px] outline-none focus:border-emerald-500"
            />
          </label>
          <button
            type="button"
            onClick={() =>
              setNotice(
                `${visibleRequests.length} authorization requests found.`,
              )
            }
            className="rounded-lg bg-emerald-700 px-4 py-2 text-[11px] font-bold text-white"
          >
            Filter
          </button>
        </div>
      </section>
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between p-4">
            <h3 className="text-sm font-extrabold">
              Pending Authorization Requests
            </h3>
            <button
              type="button"
              onClick={() => setNotice("Authorization report downloaded.")}
              className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600"
            >
              Export
            </button>
          </div>
          <table className="w-full min-w-[920px] text-left text-[10px]">
            <thead className="bg-slate-50">
              <tr>
                {[
                  "#",
                  "Request ID",
                  "Requested By",
                  "Department",
                  "Items",
                  "Total Amount",
                  "Requested Date",
                  "Priority",
                  "Status",
                  "Actions",
                ].map((heading) => (
                  <th key={heading} className="px-3 py-3 font-bold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRequests.map((request, index) => (
                <tr key={request[0]} className="border-t border-slate-100">
                  <td className="px-3 py-3">{index + 1}</td>
                  <td className="px-3 py-3 font-semibold">{request[0]}</td>
                  <td className="px-3 py-3">{request[1]}</td>
                  <td className="px-3 py-3">{request[2]}</td>
                  <td className="px-3 py-3">{request[3]}</td>
                  <td className="px-3 py-3">{request[4]}</td>
                  <td className="px-3 py-3 whitespace-nowrap">{request[5]}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded px-2 py-1 text-[9px] font-bold ${tone(request[6])}`}
                    >
                      {request[6]}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded px-2 py-1 text-[9px] font-bold ${request[7] === "Pending" ? "bg-amber-50 text-amber-700" : request[7] === "Authorized" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}
                    >
                      {request[7]}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={request[7] !== "Pending"}
                        onClick={() => updateRequest(request[0], "Authorized")}
                        className="rounded border border-emerald-200 p-1.5 text-emerald-700 disabled:opacity-40"
                        aria-label={`Authorize ${request[0]}`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={request[7] !== "Pending"}
                        onClick={() => updateRequest(request[0], "Returned")}
                        className="rounded border border-red-200 p-1.5 text-red-600 disabled:opacity-40"
                        aria-label={`Return ${request[0]}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setNotice(`${request[0]} details opened.`)
                        }
                        className="rounded border border-blue-200 p-1.5 text-blue-700"
                        aria-label={`View ${request[0]}`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">
            <span>Showing 1 to {visibleRequests.length} of 5 requests</span>
            <span>Page 1</span>
          </div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Authorization Guidelines</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-[10px]">
              <li>Review request details carefully</li>
              <li>Check budget availability</li>
              <li>Verify item availability</li>
              <li>Authorize or return with comments</li>
              <li>System will notify the Head</li>
            </ol>
            <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-[10px] text-emerald-700">
              Authorized requests will be assigned to Storekeeper.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Quick Actions</h3>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => setTab("All Requests")}
                className="w-full rounded-lg bg-blue-50 px-3 py-2 text-left text-[10px] font-bold text-blue-700"
              >
                View All Requests →
              </button>
              <button
                type="button"
                onClick={() => setNotice("Budget verification opened.")}
                className="w-full rounded-lg bg-emerald-50 px-3 py-2 text-left text-[10px] font-bold text-emerald-700"
              >
                Check Budget →
              </button>
              <button
                type="button"
                onClick={() => setNotice("Inventory overview opened.")}
                className="w-full rounded-lg bg-purple-50 px-3 py-2 text-left text-[10px] font-bold text-purple-700"
              >
                Inventory Overview →
              </button>
              <button
                type="button"
                onClick={() => setNotice("Authorization report downloaded.")}
                className="w-full rounded-lg bg-cyan-50 px-3 py-2 text-left text-[10px] font-bold text-cyan-700"
              >
                Export Report →
              </button>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Recent Activity</h3>
            <div className="mt-3 space-y-3 text-[10px]">
              <p>
                REQ-2025-0013 authorized{" "}
                <span className="block text-slate-500">1 hour ago</span>
              </p>
              <p>
                REQ-2025-0007 returned{" "}
                <span className="block text-slate-500">3 hours ago</span>
              </p>
              <p>
                REQ-2025-0006 authorized{" "}
                <span className="block text-slate-500">5 hours ago</span>
              </p>
            </div>
          </div>
        </aside>
      </section>
      {notice && (
        <p
          className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700"
          role="status"
        >
          {notice}
        </p>
      )}
    </div>
  );
}

function PropertyAdminNotificationsView({ onNavigate }) {
  const { notifications: liveNotifications, unreadCount, pagination, loading, error: notificationError, refresh, markRead: markPersistedRead, markAllRead: markPersistedAllRead } = useNotifications();
  const notifications = liveNotifications.map((notification) => [notification.title, notification.message, notification.type?.includes("stock") ? "Inventory" : notification.type?.includes("request") || notification.type?.includes("asset") ? "Requests" : notification.type?.includes("document") ? "Reports" : "System", new Date(notification.createdAt).toLocaleString(), notification.read ? "Read" : "Unread", notification.type?.includes("stock") || notification.type?.includes("lost") ? "amber" : "blue", notification._id]);
  const [tab, setTab] = useState("All");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [notificationPage, setNotificationPage] = useState(1);
  const notificationPageSize = 5;
  const visible = notifications.filter(
    (notification) =>
      tab === "All" ||
      (tab === "Unread" && notification[4] === "Unread") ||
      notification[2] === tab,
  );
  const notificationPageCount = Math.max(1, Math.ceil(visible.length / notificationPageSize));
  const currentNotificationPage = Math.min(notificationPage, notificationPageCount);
  const pagedNotifications = visible.slice((currentNotificationPage - 1) * notificationPageSize, currentNotificationPage * notificationPageSize);
  const markAllRead = async () => {
    try {
      await markPersistedAllRead();
      setActionError("");
      setNotice("All notifications marked as read.");
    } catch (requestError) {
      setNotice("");
      setActionError(requestError.response?.data?.message || "Unable to mark notifications as read.");
    }
  };
  const markRead = async (id, title) => {
    try {
      await markPersistedRead(id);
      setActionError("");
      setNotice(`${title} marked as read.`);
    } catch (requestError) {
      setNotice("");
      setActionError(requestError.response?.data?.message || "Unable to update this notification.");
    }
  };
  const totalCount = pagination.total || liveNotifications.length;
  const readCount = Math.max(0, totalCount - unreadCount);
  const unreadPercent = totalCount ? Math.round((unreadCount / totalCount) * 100) : 0;
  const readPercent = totalCount ? 100 - unreadPercent : 0;
  const tone = {
    amber: "bg-amber-50 text-amber-600",
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    purple: "bg-purple-50 text-purple-700",
  };
  return (
    <div className="w-full max-w-none space-y-5 p-5 lg:p-8">
      <div>
        <p className="text-xs font-bold text-emerald-700">
          Dashboard <span className="px-1 text-slate-400">›</span> Notifications
        </p>
        <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">
          Notifications
        </h2>
        <p className="mt-1 text-[11px] text-slate-500">
          View recent notifications and manage their read status.
        </p>
      </div>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap gap-5 text-[11px] font-bold">
          {["All", "Unread", "Requests", "Inventory", "System", "Reports"].map(
            (item) => (
              <button
                type="button"
                key={item}
                onClick={() => { setTab(item); setNotificationPage(1); }}
                className={`pb-2 ${tab === item ? "border-b-2 border-emerald-600 text-emerald-700" : "text-slate-500"}`}
              >
                {item}{" "}
                <span className="ml-1 rounded bg-slate-100 px-1.5">
                  {item === "All"
                    ? totalCount
                    : item === "Unread"
                      ? unreadCount
                      : notifications.filter(
                          (notification) => notification[2] === item,
                        ).length}
                </span>
              </button>
            ),
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={markAllRead}
            className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600"
          >
            Mark all as read
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.("Settings")}
            className="rounded-lg bg-emerald-700 px-3 py-2 text-[10px] font-bold text-white"
          >
            Notification Settings
          </button>
        </div>
      </section>
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
        <div className="space-y-4">
          <h3 className="text-sm font-extrabold">
            {tab === "All" ? "Today" : tab}
          </h3>
          {loading && <p role="status" className="rounded-lg border border-slate-200 bg-white p-5 text-xs text-slate-500">Loading notifications...</p>}
          {notificationError && <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><span>The notification request failed.</span><button type="button" onClick={() => refresh().catch(() => undefined)} className="font-bold underline">Retry</button></div>}
          {!loading && !notificationError && pagedNotifications.length === 0 && <p className="rounded-lg border border-slate-200 bg-white p-5 text-xs text-slate-500">No notifications match this view.</p>}
          {pagedNotifications.map(
            ([title, description, category, time, status, color, id]) => (
              <article
                key={id}
                className={`flex items-start gap-3 rounded-xl border p-5 shadow-sm ${status === "Unread" ? `border-${color}-200 ${tone[color]}` : "border-slate-200 bg-white"}`}
              >
                <span
                  className={`mt-1 h-3 w-3 shrink-0 rounded-full ${status === "Unread" ? "bg-emerald-600" : "bg-slate-300"}`}
                />
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tone[color]}`}
                >
                  <Bell className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-[12px] font-extrabold text-slate-800">
                    {title}
                  </h4>
                  <p className="mt-1 text-[10px] leading-5 text-slate-600">
                    {description}
                  </p>
                  <p className="mt-2 text-[9px] text-slate-500">
                    {time} <span className="px-1">•</span> {category}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={status === "Read"}
                  onClick={() => markRead(id, title)}
                  className={`rounded-lg border px-3 py-1.5 text-[9px] font-bold disabled:cursor-default disabled:opacity-60 ${status === "Unread" ? "border-amber-200 text-amber-700" : "border-emerald-200 text-emerald-700"}`}
                >
                  {status}
                </button>
                <span className="text-lg text-slate-400">›</span>
              </article>
            ),
          )}
          <p className="text-[10px] text-slate-500">
            Showing {visible.length ? (currentNotificationPage - 1) * notificationPageSize + 1 : 0} to {Math.min(currentNotificationPage * notificationPageSize, visible.length)} of {visible.length} loaded recent notifications ({totalCount} total)
          </p>
          <div className="flex items-center justify-between text-[10px] text-slate-500"><span>Page {currentNotificationPage} of {notificationPageCount}</span><div className="flex gap-2"><button type="button" disabled={currentNotificationPage === 1} onClick={() => setNotificationPage((page) => page - 1)} className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40">Previous</button><button type="button" disabled={currentNotificationPage === notificationPageCount} onClick={() => setNotificationPage((page) => page + 1)} className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40">Next</button></div></div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Notification Summary</h3>
            <div
              className="mx-auto mt-4 h-28 w-28 rounded-full"
              style={{
                background: `conic-gradient(#f59e0b 0 ${unreadPercent}%, #2f9e52 ${unreadPercent}% 100%)`,
              }}
            >
              <div className="flex h-full items-center justify-center p-6">
                <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
                  <b className="text-xl">{notifications.length}</b>
                  <span className="text-[9px] text-slate-500">Total</span>
                </div>
              </div>
            </div>
            <div className="mt-3 space-y-2 text-[10px]">
              <p>
                Unread{" "}
                <b className="float-right">
                  {unreadCount} ({unreadPercent}%)
                </b>
              </p>
              <p>
                Read{" "}
                <b className="float-right">
                  {readCount} ({readPercent}%)
                </b>
              </p>
              <p>
                Total{" "}
                <b className="float-right">{totalCount} (100%)</b>
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Quick Actions</h3>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={markAllRead}
                className="w-full rounded-lg bg-emerald-50 px-3 py-2 text-left text-[10px] font-bold text-emerald-700"
              >
                Mark all as read →
              </button>
              <button
                type="button"
                onClick={() => setTab("Requests")}
                className="w-full rounded-lg bg-blue-50 px-3 py-2 text-left text-[10px] font-bold text-blue-700"
              >
                View request notifications →
              </button>
              <button
                type="button"
                onClick={() => setTab("Inventory")}
                className="w-full rounded-lg bg-purple-50 px-3 py-2 text-left text-[10px] font-bold text-purple-700"
              >
                View inventory alerts →
              </button>
              <button
                type="button"
                onClick={() => setTab("System")}
                className="w-full rounded-lg bg-cyan-50 px-3 py-2 text-left text-[10px] font-bold text-cyan-700"
              >
                View system notifications →
              </button>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Recent Notifications</h3>
            <div className="mt-3 space-y-3 text-[10px]">
              {liveNotifications.slice(0, 3).map((notification) => (
                <p key={notification._id}>
                  {notification.title}
                  <span className="block text-slate-500">{new Date(notification.createdAt).toLocaleString()}</span>
                </p>
              ))}
              {!liveNotifications.length && !loading && <p className="text-slate-500">No recent notifications.</p>}
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.("Audit Logs")}
              className="mt-3 text-[10px] font-bold text-emerald-700"
            >
              View audit activity →
            </button>
          </div>
        </aside>
      </section>
      {notice && (
        <p
          className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700"
          role="status"
        >
          {notice}
        </p>
      )}
      {actionError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">{actionError}</p>}
    </div>
  );
}

function LegacyPropertyAdminReportsView() {
  const [reportType, setReportType] = useState("All Reports");
  const [department, setDepartment] = useState("All Departments");
  const [category, setCategory] = useState("All Categories");
  const [notice, setNotice] = useState("");
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(true);
  useEffect(() => {
    reportService.summary().then(({ data }) => setReportData(data.data)).catch(() => setNotice("Unable to load live report data.")).finally(() => setReportLoading(false));
  }, []);
  const summary = reportData?.summary || {};
  const reports = [
    [
      "Inventory Summary Report",
      "Inventory Summary",
      "All Departments",
      "May 1 - May 11, 2025",
      "PDF",
    ],
    [
      "Stock Movement Report",
      "Stock Movement",
      "All Departments",
      "May 1 - May 11, 2025",
      "Excel",
    ],
    [
      "Low Stock Report",
      "Low Stock",
      "All Departments",
      "May 1 - May 11, 2025",
      "PDF",
    ],
    [
      "Items Issued Report",
      "Items Issued",
      "All Departments",
      "May 1 - May 11, 2025",
      "Excel",
    ],
    [
      "Items Received Report",
      "Items Received",
      "All Departments",
      "May 1 - May 11, 2025",
      "PDF",
    ],
  ];
  const action = (message) => setNotice(`Smart reports: ${message}`);
  const reset = () => {
    setReportType("All Reports");
    setDepartment("All Departments");
    setCategory("All Categories");
    action("filters reset.");
  };
  return (
    <div className="mx-auto max-w-[1180px] space-y-5 p-5 lg:p-8">
      <div>
        <p className="text-xs font-bold text-emerald-700">
          Dashboard <span className="px-1 text-slate-400">›</span> Reports
        </p>
        <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">Reports</h2>
        <p className="mt-1 text-[11px] text-slate-500">
          Smart operational reports for inventory, requests, and store activity.
        </p>
      </div>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Items"
          value={reportLoading ? "..." : summary.requestCount ?? 0}
          subtitle="All Items"
          icon={Package}
          tone="text-blue-600"
        />
        <StatCard
          title="Items Received"
          value={reportLoading ? "..." : summary.transactionCount ?? 0}
          subtitle="This Month · +12.5%"
          icon={Download}
          tone="text-emerald-600"
        />
        <StatCard
          title="Items Issued"
          value={reportLoading ? "..." : summary.issuedQuantity ?? 0}
          subtitle="This Month · +8.3%"
          icon={FileSpreadsheet}
          tone="text-purple-600"
        />
        <StatCard
          title="Low Stock Items"
          value={reportLoading ? "..." : summary.lowStockCount ?? 0}
          subtitle="Needs Attention"
          icon={ShieldAlert}
          tone="text-amber-600"
        />
        <StatCard
          title="Total Value (ETB)"
          value={reportLoading ? "..." : summary.approved ?? summary.approvedRequestCount ?? 0}
          subtitle="Current Inventory Value"
          icon={CheckCircle2}
          tone="text-blue-600"
        />
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1.2fr_auto_auto] items-end">
          <label className="text-[10px] font-bold">
            Report Type
            <select
              value={reportType}
              onChange={(event) => setReportType(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"
            >
              <option>All Reports</option>
              <option>Inventory Summary</option>
              <option>Stock Movement</option>
              <option>Low Stock</option>
              <option>Items Issued</option>
              <option>Items Received</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Department
            <select
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"
            >
              <option>All Departments</option>
              <option>Finance</option>
              <option>Administration</option>
              <option>ICT</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Category
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"
            >
              <option>All Categories</option>
              <option>Office Supplies</option>
              <option>Electronics</option>
              <option>Printer Supplies</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Date Range
            <select className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>May 1 - May 11, 2025</option>
              <option>April 2025</option>
              <option>Q1 2025</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => action(`report generated for ${reportType}.`)}
            className="rounded-lg bg-[#6b250f] px-4 py-2 text-[11px] font-bold text-white hover:bg-[#521b0b]"
          >
            Generate Report
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </section>
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-1">
            <h3 className="text-xs font-extrabold">Stock Movement Trend</h3>
            <div className="mt-4 flex h-40 items-end gap-2 border-b border-l border-slate-200 px-3">
              {[45, 58, 50, 72, 66, 84, 92].map((height, index) => (
                <div
                  key={index}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                >
                  <div
                    className="w-full rounded-t bg-emerald-500"
                    style={{ height: `${height}%` }}
                  />
                  <span className="text-[8px] text-slate-500">
                    {["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun"][index]}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-center gap-3 text-[9px]">
              <span>
                <i className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />
                Received
              </span>
              <span>
                <i className="mr-1 inline-block h-2 w-2 rounded-full bg-blue-500" />
                Issued
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">
              Top Categories by Value (ETB)
            </h3>
            <div
              className="mx-auto mt-5 h-32 w-32 rounded-full"
              style={{
                background:
                  "conic-gradient(#2563eb 0 45%, #2f9e52 45% 70%, #f59e0b 70% 85%, #9333ea 85% 100%)",
              }}
            >
              <div className="flex h-full items-center justify-center p-7">
                <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
                  <b className="text-lg">128,450</b>
                  <span className="text-[8px] text-slate-500">Total Value</span>
                </div>
              </div>
            </div>
            <div className="mt-3 space-y-1 text-[9px]">
              <p>
                Office Supplies <b className="float-right">45%</b>
              </p>
              <p>
                IT Supplies <b className="float-right">25%</b>
              </p>
              <p>
                Stationery <b className="float-right">15%</b>
              </p>
              <p>
                Cleaning Supplies <b className="float-right">7%</b>
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-1">
            <h3 className="text-xs font-extrabold">
              Inventory Value Trend (ETB)
            </h3>
            <svg viewBox="0 0 300 150" className="mt-4 h-40 w-full">
              <polyline
                points="5,115 50,100 95,108 140,83 185,92 230,60 275,45"
                fill="none"
                stroke="#2563eb"
                strokeWidth="3"
              />
              <polyline
                points="5,115 50,100 95,108 140,83 185,92 230,60 275,45 275,145 5,145"
                fill="#dbeafe"
                opacity="0.8"
              />
              {[5, 50, 95, 140, 185, 230, 275].map((x, index) => (
                <circle
                  key={x}
                  cx={x}
                  cy={[115, 100, 108, 83, 92, 60, 45][index]}
                  r="4"
                  fill="#2563eb"
                />
              ))}
            </svg>
            <div className="flex justify-around text-[9px] text-slate-500">
              {["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun"].map(
                (month) => (
                  <span key={month}>{month}</span>
                ),
              )}
            </div>
          </div>
        </div>
        <aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-xs font-extrabold">Report Shortcuts</h3>
          <div className="mt-3 space-y-2">
            {[
              "Inventory Summary Report",
              "Stock Movement Report",
              "Low Stock Report",
              "Items Issued Report",
              "Items Received Report",
              "Category Analysis Report",
              "Department Usage Report",
            ].map((name) => (
              <button
                type="button"
                key={name}
                onClick={() => action(`${name} opened.`)}
                className="flex w-full items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-left text-[10px] font-bold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                {name}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => action("all reports opened.")}
            className="mt-3 w-full text-[10px] font-bold text-emerald-700"
          >
            View All Reports ›
          </button>
        </aside>
      </section>
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between p-4">
            <h3 className="text-xs font-extrabold">Reports History</h3>
            <span className="text-[10px] text-slate-500">
              {reports.length} reports
            </span>
          </div>
          <table className="w-full min-w-[850px] text-left text-xs">
            <thead className="bg-slate-50">
              <tr>
                {[
                  "Report Name",
                  "Report Type",
                  "Department",
                  "Date Range",
                  "Generated By",
                  "Generated On",
                  "Format",
                  "Action",
                ].map((heading) => (
                  <th key={heading} className="px-3 py-3 font-bold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report[0]} className="border-t border-slate-100">
                  <td className="px-3 py-3 font-semibold">{report[0]}</td>
                  <td className="px-3 py-3">{report[1]}</td>
                  <td className="px-3 py-3">{report[2]}</td>
                  <td className="px-3 py-3">{report[3]}</td>
                  <td className="px-3 py-3">Eyob Teshome</td>
                  <td className="px-3 py-3">May 11, 2025 10:30 AM</td>
                  <td className="px-3 py-3 font-bold text-emerald-700">
                    {report[4]}
                  </td>
                  <td className="px-3 py-3">
                    <span className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => action(`${report[0]} preview opened.`)}
                        className="rounded border border-slate-200 p-1.5 text-slate-600"
                        aria-label={`Preview ${report[0]}`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => action(`${report[0]} downloaded.`)}
                        className="rounded border border-blue-200 p-1.5 text-blue-700"
                        aria-label={`Download ${report[0]}`}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">
            <span>Showing 1 to 5 of 12 entries</span>
            <div className="flex gap-1">
              <button
                type="button"
                className="rounded border border-slate-200 px-2 py-1"
              >
                ‹
              </button>
              <button
                type="button"
                className="rounded bg-emerald-700 px-2.5 py-1 font-bold text-white"
              >
                1
              </button>
              <button
                type="button"
                className="rounded border border-slate-200 px-2 py-1"
              >
                2
              </button>
              <button
                type="button"
                className="rounded border border-slate-200 px-2 py-1"
              >
                3
              </button>
              <button
                type="button"
                className="rounded border border-slate-200 px-2 py-1"
              >
                ›
              </button>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-xs font-extrabold">Summary (This Month)</h3>
          <div className="mt-3 divide-y divide-slate-100 text-[10px]">
            {[
              ["Items Received", "857"],
              ["Items Issued", "632"],
              ["Items Returned", "45"],
              ["Net Stock Added", "225"],
              ["Total Departments", String(DEPARTMENTS.length)],
              ["Total Categories", "18"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between py-2">
                <span>{label}</span>
                <b>{value}</b>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => action("summary downloaded.")}
            className="mt-4 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-amber-50 px-3 py-2 text-[10px] font-bold text-amber-700"
          >
            <Download className="h-3.5 w-3.5" />
            Download Summary
          </button>
        </div>
      </section>
      {notice && (
        <p
          className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700"
          role="status"
        >
          {notice}
        </p>
      )}
    </div>
  );
}

void LegacyPropertyAdminReportsView;

function PropertyAdminAssignView() {
  const [requests, setRequests] = useState([
    [
      "REQ-2025-0132",
      "Abebe Kebede",
      "Administration",
      "A4 Paper (ream)",
      10,
      "High",
      "May 11, 2025 09:15 AM",
      "1,200",
      "Unassigned",
    ],
    [
      "REQ-2025-0133",
      "Lidetu Teshome",
      "Finance",
      "Blue Pen (pcs)",
      30,
      "High",
      "May 11, 2025 10:42 AM",
      "750",
      "Unassigned",
    ],
    [
      "REQ-2025-0134",
      "Fitsum Gebre",
      "Examination",
      "Stapler Pin (24/6)",
      20,
      "Normal",
      "May 11, 2025 11:05 AM",
      "2,400",
      "Unassigned",
    ],
    [
      "REQ-2025-0135",
      "Selam Tesfaye",
      "Human Resource",
      "File Folder (pcs)",
      15,
      "High",
      "May 10, 2025 04:30 PM",
      "450",
      "Unassigned",
    ],
    [
      "REQ-2025-0136",
      "Mekdes Alemu",
      "Student Affairs",
      "Marker (pcs)",
      12,
      "Normal",
      "May 10, 2025 02:18 PM",
      "360",
      "Unassigned",
    ],
  ]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Unassigned");
  const [notice, setNotice] = useState("");
  const visibleRequests = requests.filter(
    (request) =>
      `${request[0]} ${request[1]} ${request[2]} ${request[3]}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (status === "All Statuses" || request[8] === status),
  );
  const assignRequest = (requestId) => {
    setRequests((current) =>
      current.map((request) =>
        request[0] === requestId
          ? [...request.slice(0, 8), "Assigned"]
          : request,
      ),
    );
    setNotice(`${requestId} assigned to the next available storekeeper.`);
  };
  const priorityTone = (value) =>
    value === "High" ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-700";
  return (
    <div className="mx-auto max-w-[1180px] space-y-5 p-5 lg:p-8">
      <div>
        <p className="text-xs font-bold text-emerald-700">
          Dashboard <span className="px-1 text-slate-400">›</span> Assign to
          Storekeeper
        </p>
        <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">
          Assign to Storekeeper
        </h2>
        <p className="mt-1 text-[11px] text-slate-500">
          Assign authorized requests to available storekeepers for fulfilment.
        </p>
      </div>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Unassigned Requests"
          value="5"
          subtitle="Needs Assignment"
          icon={UserRound}
          tone="text-orange-600"
        />
        <StatCard
          title="Assigned Today"
          value="2"
          subtitle="This Today"
          icon={CheckCircle2}
          tone="text-blue-600"
        />
        <StatCard
          title="Assigned This Month"
          value="16"
          subtitle="This Month"
          icon={CalendarDays}
          tone="text-emerald-600"
        />
        <StatCard
          title="Total Storekeepers"
          value="6"
          subtitle="Active Users"
          icon={Users}
          tone="text-purple-600"
        />
        <StatCard
          title="Total Items to Assign"
          value="1,256"
          subtitle="Total Quantity"
          icon={Package}
          tone="text-amber-600"
        />
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr_auto_auto] items-end">
          <label className="text-[10px] font-bold">
            Search requests
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by request ID, item or department..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px] outline-none focus:border-emerald-500"
            />
          </label>
          <label className="text-[10px] font-bold">
            Department
            <select className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>All Departments</option>
              <option>Administration</option>
              <option>Finance</option>
              <option>Examination</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Item Category
            <select className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>All Categories</option>
              <option>Office Supplies</option>
              <option>Stationery</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"
            >
              <option>Unassigned</option>
              <option>Assigned</option>
              <option>All Statuses</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() =>
              setNotice(
                `${visibleRequests.length} requests shown for assignment.`,
              )
            }
            className="rounded-lg bg-[#6b250f] px-4 py-2 text-[11px] font-bold text-white"
          >
            Filter
          </button>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setStatus("Unassigned");
              setNotice("Assignment filters reset.");
            }}
            className="rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600"
          >
            Reset
          </button>
        </div>
      </section>
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div className="flex gap-5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setStatus("Unassigned")}
                className={
                  status === "Unassigned"
                    ? "border-b-2 border-orange-600 pb-2 text-orange-700"
                    : "pb-2 text-slate-500"
                }
              >
                All Unassigned (5)
              </button>
              <button
                type="button"
                onClick={() => setStatus("Assigned")}
                className={
                  status === "Assigned"
                    ? "border-b-2 border-emerald-600 pb-2 text-emerald-700"
                    : "pb-2 text-slate-500"
                }
              >
                Assigned (11)
              </button>
              <button
                type="button"
                onClick={() =>
                  setNotice("Recently assigned request history opened.")
                }
                className="pb-2 text-slate-500"
              >
                Recently Assigned (5)
              </button>
            </div>
            <button
              type="button"
              onClick={() =>
                setNotice("Assignment list exported successfully.")
              }
              className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600"
            >
              Export
            </button>
          </div>
          <table className="w-full min-w-[980px] text-left text-[10px]">
            <thead className="bg-slate-50">
              <tr>
                {[
                  "Request ID",
                  "Requested By",
                  "Department",
                  "Item",
                  "Qty",
                  "Priority",
                  "Requested Date",
                  "Est. Value (ETB)",
                  "Action",
                ].map((heading) => (
                  <th key={heading} className="px-3 py-3 font-bold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRequests.map((request) => (
                <tr key={request[0]} className="border-t border-slate-100">
                  <td className="px-3 py-3 font-semibold">{request[0]}</td>
                  <td className="px-3 py-3">{request[1]}</td>
                  <td className="px-3 py-3">{request[2]}</td>
                  <td className="px-3 py-3 font-semibold">{request[3]}</td>
                  <td className="px-3 py-3">{request[4]}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded px-2 py-1 text-[9px] font-bold ${priorityTone(request[5])}`}
                    >
                      {request[5]}
                    </span>
                  </td>
                  <td className="px-3 py-3">{request[6]}</td>
                  <td className="px-3 py-3">{request[7]}</td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      disabled={request[8] === "Assigned"}
                      onClick={() => assignRequest(request[0])}
                      className="rounded-lg border border-orange-200 px-3 py-1.5 text-[10px] font-bold text-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {request[8] === "Assigned" ? "Assigned" : "Assign"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">
            <span>Showing {visibleRequests.length} of 5 entries</span>
            <span>Page 1</span>
          </div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Storekeeper Overview</h3>
            <div
              className="mx-auto mt-4 h-28 w-28 rounded-full"
              style={{
                background: "conic-gradient(#2f9e52 0 100%, #e2e8f0 100%)",
              }}
            >
              <div className="flex h-full items-center justify-center p-6">
                <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
                  <b className="text-xl">6</b>
                  <span className="text-[9px] text-slate-500">Total</span>
                </div>
              </div>
            </div>
            <p className="mt-3 text-center text-[10px] text-emerald-700">
              6 Active · 0 Busy · 0 Inactive
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Available Storekeepers</h3>
            <div className="mt-3 space-y-2 text-[10px]">
              {[
                "Kebede M.",
                "Yohanna A.",
                "Samuel T.",
                "Eden G.",
                "Biniyam A.",
                "Nahom S.",
              ].map((name) => (
                <div key={name} className="flex items-center gap-2">
                  <i className="h-2 w-2 rounded-full bg-emerald-600" />
                  <span className="flex-1">{name}</span>
                  <span className="rounded bg-emerald-50 px-2 py-1 font-bold text-emerald-700">
                    Available
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setNotice("All storekeepers opened.")}
              className="mt-3 w-full text-[10px] font-bold text-emerald-700"
            >
              View All Storekeepers
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Quick Actions</h3>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => setNotice("Bulk assignment workflow opened.")}
                className="w-full rounded-lg bg-emerald-50 px-3 py-2 text-left text-[10px] font-bold text-emerald-700"
              >
                Bulk Assign Requests
              </button>
              <button
                type="button"
                onClick={() => setNotice("Assignment history opened.")}
                className="w-full rounded-lg bg-blue-50 px-3 py-2 text-left text-[10px] font-bold text-blue-700"
              >
                View Assignment History
              </button>
              <button
                type="button"
                onClick={() => setNotice("Storekeeper workload report opened.")}
                className="w-full rounded-lg bg-purple-50 px-3 py-2 text-left text-[10px] font-bold text-purple-700"
              >
                Storekeeper Workload Report
              </button>
            </div>
          </div>
        </aside>
      </section>
      {notice && (
        <p
          className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700"
          role="status"
        >
          {notice}
        </p>
      )}
    </div>
  );
}

function LegacyPropertyAdminInventoryView() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All Status");
  const [notice, setNotice] = useState("");
  const [page, setPage] = useState(1);
  const inventoryItems = [
    [
      "IT-2025-0012",
      "HP LaserJet Toner 85A",
      "IT Supplies",
      "Administration",
      25,
      "Pcs",
      "2,450",
      "61,250",
      "In Stock",
    ],
    [
      "ST-2025-0023",
      "Blue Pen (pcs)",
      "Stationery",
      "Finance",
      150,
      "Pcs",
      "12",
      "1,800",
      "In Stock",
    ],
    [
      "ST-2025-0015",
      "A4 Paper (ream)",
      "Stationery",
      "Administration",
      10,
      "Ream",
      "120",
      "1,200",
      "Low Stock",
    ],
    [
      "OF-2025-0007",
      "Stapler Pin (24/6)",
      "Office Supplies",
      "Examination",
      2,
      "Pcs",
      "85",
      "170",
      "Low Stock",
    ],
    [
      "IT-2025-0004",
      "USB Flash Drive 32GB",
      "IT Supplies",
      "Student Affairs",
      0,
      "Pcs",
      "180",
      "0",
      "Out of Stock",
    ],
  ];
  const filteredInventoryItems = inventoryItems.filter(
    (item) =>
      `${item[0]} ${item[1]} ${item[2]}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (status === "All Status" || item[8] === status),
  );
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filteredInventoryItems.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleItems = filteredInventoryItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const action = (message) => setNotice(`Smart inventory: ${message}`);
  return (
    <div className="mx-auto max-w-[1180px] space-y-5 p-5 lg:p-8">
      <div>
        <p className="text-xs font-bold text-emerald-700">
          Dashboard <span className="px-1 text-slate-400">›</span> Inventory
          Overview
        </p>
        <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">
          Inventory Overview
        </h2>
        <p className="mt-1 text-[11px] text-slate-500">
          Monitor stock levels, value, movement, and low-stock risks.
        </p>
      </div>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Items"
          value="1,256"
          subtitle="All Items"
          icon={Package}
          tone="text-purple-600"
        />
        <StatCard
          title="Total Quantity"
          value="15,430"
          subtitle="All Items"
          icon={Warehouse}
          tone="text-emerald-600"
        />
        <StatCard
          title="Low Stock Items"
          value="23"
          subtitle="Needs Attention"
          icon={ShieldAlert}
          tone="text-amber-600"
        />
        <StatCard
          title="Out of Stock Items"
          value="4"
          subtitle="Out of Stock"
          icon={X}
          tone="text-red-600"
        />
        <StatCard
          title="Total Value (ETB)"
          value="128,450"
          subtitle="Inventory Value"
          icon={Download}
          tone="text-blue-600"
        />
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr_auto_auto] items-end">
          <label className="text-[10px] font-bold">
            Search inventory
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by item name, code or category..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px] outline-none focus:border-emerald-500"
            />
          </label>
          <label className="text-[10px] font-bold">
            Category
            <select className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>All Categories</option>
              <option>Stationery</option>
              <option>IT Supplies</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Department
            <select className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>All Departments</option>
              <option>Administration</option>
              <option>Finance</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Stock Status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"
            >
              <option>All Status</option>
              <option>In Stock</option>
              <option>Low Stock</option>
              <option>Out of Stock</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() =>
              action(`${visibleItems.length} inventory items shown.`)
            }
            className="rounded-lg bg-[#6b250f] px-4 py-2 text-[11px] font-bold text-white"
          >
            Filter
          </button>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setStatus("All Status");
              action("filters reset.");
            }}
            className="rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600"
          >
            Reset
          </button>
        </div>
      </section>
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Stock Status Overview</h3>
            <div
              className="mx-auto mt-4 h-32 w-32 rounded-full"
              style={{
                background:
                  "conic-gradient(#2f9e52 0 82%, #f59e0b 82% 84%, #ef4444 84% 84.3%, #cbd5e1 84.3% 100%)",
              }}
            >
              <div className="flex h-full items-center justify-center p-7">
                <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
                  <b className="text-xl">1,256</b>
                  <span className="text-[8px] text-slate-500">Total Items</span>
                </div>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-[9px]">
              <p>
                <i className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-600" />
                In Stock <b className="float-right">1,029 (81.9%)</b>
              </p>
              <p>
                <i className="mr-2 inline-block h-2 w-2 rounded-full bg-amber-500" />
                Low Stock <b className="float-right">23 (1.8%)</b>
              </p>
              <p>
                <i className="mr-2 inline-block h-2 w-2 rounded-full bg-red-500" />
                Out of Stock <b className="float-right">4 (0.3%)</b>
              </p>
              <p>
                <i className="mr-2 inline-block h-2 w-2 rounded-full bg-slate-300" />
                Inactive <b className="float-right">200 (15.9%)</b>
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">
              Stock Value by Category (ETB)
            </h3>
            <div className="mt-5 space-y-4 text-[9px]">
              {[
                ["Office Supplies", "45,230", "bg-blue-600", "88%"],
                ["Stationery", "28,450", "bg-emerald-600", "60%"],
                ["IT Supplies", "22,150", "bg-amber-500", "48%"],
                ["Furniture", "18,300", "bg-purple-600", "38%"],
                ["Others", "14,320", "bg-cyan-600", "30%"],
              ].map(([name, value, color, width]) => (
                <div key={name}>
                  <div className="mb-1 flex justify-between">
                    <span>{name}</span>
                    <b>{value}</b>
                  </div>
                  <div className="h-3 rounded bg-slate-100">
                    <div className={`h-3 rounded ${color}`} style={{ width }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">
              Inventory Trend (Last 6 Months)
            </h3>
            <svg viewBox="0 0 300 160" className="mt-4 h-40 w-full">
              <polyline
                points="5,125 55,105 105,95 155,105 205,75 250,70 295,40"
                fill="none"
                stroke="#d97706"
                strokeWidth="3"
              />
              <polyline
                points="5,125 55,105 105,95 155,105 205,75 250,70 295,40 295,150 5,150"
                fill="#fef3c7"
                opacity="0.8"
              />
              {[5, 55, 105, 155, 205, 250, 295].map((x, index) => (
                <circle
                  key={x}
                  cx={x}
                  cy={[125, 105, 95, 105, 75, 70, 40][index]}
                  r="4"
                  fill="#d97706"
                />
              ))}
            </svg>
            <div className="flex justify-around text-[9px] text-slate-500">
              {["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun"].map(
                (month) => (
                  <span key={month}>{month}</span>
                ),
              )}
            </div>
          </div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Quick Summary</h3>
            <div className="mt-3 divide-y divide-slate-100 text-[10px]">
              {[
                ["Total Items", "1,256"],
                ["Total Quantity", "15,430"],
                ["Total Value (ETB)", "128,450"],
                ["Low Stock Items", "23"],
                ["Out of Stock Items", "4"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between py-2">
                  <span>{label}</span>
                  <b>{value}</b>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => action("quick summary details opened.")}
              className="mt-3 w-full rounded-lg bg-amber-50 py-2 text-[10px] font-bold text-amber-700"
            >
              View Details
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Top Low Stock Items</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-[10px]">
              {[
                "A4 Paper (ream)",
                "Stapler Pin (24/6)",
                "Toner Cartridge 85A",
                "Blue Pen (pcs)",
                "File Folder (pcs)",
              ].map((name, index) => (
                <li key={name} className="flex justify-between">
                  <span>{name}</span>
                  <b className="rounded bg-amber-50 px-1.5 text-amber-700">
                    {[10, 2, 3, 12, 8][index]}
                  </b>
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => setStatus("Low Stock")}
              className="mt-3 w-full text-[10px] font-bold text-amber-700"
            >
              View All
            </button>
          </div>
        </aside>
      </section>
      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between p-4">
          <h3 className="text-xs font-extrabold">Inventory Items</h3>
          <button
            type="button"
            onClick={() => action("inventory exported successfully.")}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </div>
        <table className="w-full min-w-[900px] text-left text-[10px]">
          <thead className="bg-slate-50">
            <tr>
              {[
                "Item Code",
                "Item Name",
                "Category",
                "Department",
                "Qty in Stock",
                "Unit",
                "Unit Price (ETB)",
                "Total Value (ETB)",
                "Status",
                "Action",
              ].map((heading) => (
                <th key={heading} className="px-3 py-3 font-bold">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleItems.map((item) => (
              <tr key={item[0]} className="border-t border-slate-100">
                <td className="px-3 py-3 font-semibold">{item[0]}</td>
                <td className="px-3 py-3 font-semibold">{item[1]}</td>
                <td className="px-3 py-3">{item[2]}</td>
                <td className="px-3 py-3">{item[3]}</td>
                <td className="px-3 py-3 font-bold">{item[4]}</td>
                <td className="px-3 py-3">{item[5]}</td>
                <td className="px-3 py-3">{item[6]}</td>
                <td className="px-3 py-3">{item[7]}</td>
                <td className="px-3 py-3">
                  <span
                    className={`rounded px-2 py-1 text-[9px] font-bold ${item[8] === "In Stock" ? "bg-emerald-50 text-emerald-700" : item[8] === "Low Stock" ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-600"}`}
                  >
                    {item[8]}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => action(`${item[1]} details opened.`)}
                    className="rounded border border-slate-200 p-1.5 text-slate-600"
                    aria-label={`View ${item[1]}`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <DashboardPagination page={currentPage} pageCount={pageCount} total={filteredInventoryItems.length} pageSize={pageSize} onPageChange={setPage} />
      </section>
      {notice && (
        <p
          className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700"
          role="status"
        >
          {notice}
        </p>
      )}
    </div>
  );
}

function LegacyPropertyAdminItemsView() {
  const [items, setItems] = useState([
    [
      "IT-2025-0012",
      "HP LaserJet Toner 85A",
      "IT Supplies",
      "Administration",
      "Pcs",
      25,
      "2,450",
      "61,250",
      "In Stock",
    ],
    [
      "ST-2025-0023",
      "Blue Pen (pcs)",
      "Stationery",
      "Finance",
      "Pcs",
      150,
      "12",
      "1,800",
      "In Stock",
    ],
    [
      "ST-2025-0015",
      "A4 Paper (ream)",
      "Stationery",
      "Administration",
      "Ream",
      10,
      "120",
      "1,200",
      "Low Stock",
    ],
    [
      "OF-2025-0007",
      "Stapler Pin (24/6)",
      "Office Supplies",
      "Examination",
      "Pcs",
      2,
      "85",
      "170",
      "Low Stock",
    ],
    [
      "IT-2025-0004",
      "USB Flash Drive 32GB",
      "IT Supplies",
      "Student Affairs",
      "Pcs",
      0,
      "180",
      "0",
      "Out of Stock",
    ],
    [
      "ST-2025-0021",
      "File Folder (pcs)",
      "Stationery",
      "Human Resource",
      "Pcs",
      18,
      "8",
      "144",
      "In Stock",
    ],
    [
      "OF-2025-0011",
      "Marker (pcs)",
      "Office Supplies",
      "Academic Affairs",
      "Pcs",
      12,
      "15",
      "180",
      "In Stock",
    ],
    [
      "IT-2025-0018",
      "Network Cable (m)",
      "IT Supplies",
      "IT Department",
      "Meter",
      45,
      "35",
      "1,575",
      "In Stock",
    ],
    [
      "CL-2025-0003",
      "Cleaning Detergent (L)",
      "Cleaning Supplies",
      "Maintenance",
      "Liter",
      6,
      "95",
      "570",
      "Low Stock",
    ],
    [
      "ST-2025-0009",
      "Notebook (pcs)",
      "Stationery",
      "Administration",
      "Pcs",
      0,
      "25",
      "0",
      "Out of Stock",
    ],
  ]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All Status");
  const [notice, setNotice] = useState("");
  const [page, setPage] = useState(1);
  const filteredItems = items.filter(
    (item) =>
      `${item[0]} ${item[1]} ${item[2]}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (status === "All Status" || item[8] === status),
  );
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleItems = filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const removeItem = (code) => {
    setItems((current) => current.filter((item) => item[0] !== code));
    setNotice(`${code} removed from the visible item list.`);
  };
  const itemTone = (value) =>
    value === "In Stock"
      ? "bg-emerald-50 text-emerald-700"
      : value === "Low Stock"
        ? "bg-amber-50 text-amber-700"
        : "bg-red-50 text-red-600";
  return (
    <div className="mx-auto max-w-[1180px] space-y-5 p-5 lg:p-8">
      <div>
        <p className="text-xs font-bold text-emerald-700">
          Dashboard <span className="px-1 text-slate-400">›</span> Items
          Management
        </p>
        <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">
          Items Management
        </h2>
        <p className="mt-1 text-[11px] text-slate-500">
          Manage inventory items, stock status, categories, and item values.
        </p>
      </div>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Items"
          value="1,256"
          subtitle="All Items"
          icon={Package}
          tone="text-purple-600"
        />
        <StatCard
          title="Active Items"
          value="1,102"
          subtitle="87.7% Active"
          icon={CheckCircle2}
          tone="text-emerald-600"
        />
        <StatCard
          title="Low Stock Items"
          value="23"
          subtitle="Needs Attention"
          icon={Package}
          tone="text-amber-600"
        />
        <StatCard
          title="Out of Stock Items"
          value="4"
          subtitle="Out of Stock"
          icon={X}
          tone="text-red-600"
        />
        <StatCard
          title="Total Value (ETB)"
          value="128,450"
          subtitle="Total Inventory Value"
          icon={Download}
          tone="text-blue-600"
        />
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_auto_auto] items-end">
          <label className="text-[10px] font-bold">
            Search items
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, code or barcode..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px] outline-none focus:border-emerald-500"
            />
          </label>
          <label className="text-[10px] font-bold">
            Category
            <select className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>All Categories</option>
              <option>Stationery</option>
              <option>IT Supplies</option>
              <option>Office Supplies</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Department
            <select className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>All Departments</option>
              <option>Administration</option>
              <option>Finance</option>
              <option>ICT</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Unit
            <select className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <option>All Units</option>
              <option>Pcs</option>
              <option>Ream</option>
              <option>Liter</option>
            </select>
          </label>
          <label className="text-[10px] font-bold">
            Status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"
            >
              <option>All Status</option>
              <option>In Stock</option>
              <option>Low Stock</option>
              <option>Out of Stock</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() =>
              setNotice(
                `Smart item filter applied: ${visibleItems.length} items shown.`,
              )
            }
            className="rounded-lg bg-[#6b250f] px-4 py-2 text-[11px] font-bold text-white"
          >
            Filter
          </button>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setStatus("All Status");
              setNotice("Item filters reset.");
            }}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </section>
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 p-4">
            <h3 className="text-sm font-extrabold">
              Items List <span className="text-red-600">(1,256)</span>
            </h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setNotice("New item form opened.")}
                className="rounded-lg bg-[#6b250f] px-3 py-2 text-[10px] font-bold text-white"
              >
                + Add New Item
              </button>
              <button
                type="button"
                onClick={() => setNotice("Import workflow opened.")}
                className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600"
              >
                Import
              </button>
              <button
                type="button"
                onClick={() => setNotice("Item list exported successfully.")}
                className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600"
              >
                Export
              </button>
            </div>
          </div>
          <table className="w-full min-w-[1050px] text-left text-[10px]">
            <thead className="bg-slate-50">
              <tr>
                {[
                  "Item Code",
                  "Item Name",
                  "Category",
                  "Department",
                  "Unit",
                  "Qty in Stock",
                  "Unit Price (ETB)",
                  "Total Value (ETB)",
                  "Status",
                  "Last Updated",
                  "Action",
                ].map((heading) => (
                  <th key={heading} className="px-3 py-3 font-bold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleItems.map((item) => (
                <tr key={item[0]} className="border-t border-slate-100">
                  <td className="px-3 py-3 font-semibold">{item[0]}</td>
                  <td className="px-3 py-3 font-semibold">{item[1]}</td>
                  <td className="px-3 py-3">
                    <span className="rounded bg-blue-50 px-2 py-1 text-[9px] font-bold text-blue-700">
                      {item[2]}
                    </span>
                  </td>
                  <td className="px-3 py-3">{item[3]}</td>
                  <td className="px-3 py-3">{item[4]}</td>
                  <td className="px-3 py-3 font-bold">{item[5]}</td>
                  <td className="px-3 py-3">{item[6]}</td>
                  <td className="px-3 py-3">{item[7]}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded px-2 py-1 text-[9px] font-bold ${itemTone(item[8])}`}
                    >
                      {item[8]}
                    </span>
                  </td>
                  <td className="px-3 py-3">May 11, 2025</td>
                  <td className="px-3 py-3">
                    <span className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setNotice(`${item[1]} details opened.`)}
                        className="rounded border border-slate-200 p-1.5 text-slate-600"
                        aria-label={`View ${item[1]}`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setNotice(`${item[1]} edit form opened.`)
                        }
                        className="rounded border border-blue-200 p-1.5 text-blue-700"
                        aria-label={`Edit ${item[1]}`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item[0])}
                        className="rounded border border-red-200 p-1.5 text-red-600"
                        aria-label={`Delete ${item[1]}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <DashboardPagination page={currentPage} pageCount={pageCount} total={filteredItems.length} pageSize={pageSize} onPageChange={setPage} />
        </div>
        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Items by Category</h3>
            <div
              className="mx-auto mt-4 h-32 w-32 rounded-full"
              style={{
                background:
                  "conic-gradient(#2f9e52 0 45%, #2563eb 45% 70%, #f59e0b 70% 85%, #9333ea 85% 100%)",
              }}
            >
              <div className="flex h-full items-center justify-center p-7">
                <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
                  <b className="text-xl">1,256</b>
                  <span className="text-[8px] text-slate-500">Total Items</span>
                </div>
              </div>
            </div>
            <div className="mt-3 space-y-1 text-[9px]">
              <p>
                Stationery <b className="float-right">45%</b>
              </p>
              <p>
                IT Supplies <b className="float-right">25%</b>
              </p>
              <p>
                Office Supplies <b className="float-right">15%</b>
              </p>
              <p>
                Cleaning Supplies <b className="float-right">7%</b>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNotice("All categories opened.")}
              className="mt-3 w-full text-[10px] font-bold text-emerald-700"
            >
              View All Categories ›
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold">Top Low Stock Items</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-[10px]">
              {[
                "A4 Paper (ream)",
                "Stapler Pin (24/6)",
                "File Folder (pcs)",
                "Marker (pcs)",
                "Cleaning Detergent (L)",
              ].map((name, index) => (
                <li key={name} className="flex justify-between gap-2">
                  <span>{name}</span>
                  <b className="rounded bg-amber-50 px-1.5 text-amber-700">
                    {[10, 2, 18, 12, 6][index]}
                  </b>
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => setStatus("Low Stock")}
              className="mt-3 w-full text-[10px] font-bold text-amber-700"
            >
              View All Low Stock Items
            </button>
          </div>
        </aside>
      </section>
      {notice && (
        <p
          className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700"
          role="status"
        >
          {notice}
        </p>
      )}
    </div>
  );
}

void LegacyPropertyAdminInventoryView;

function PropertyAdminInventoryView() {
  const [records, setRecords] = useState([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingItem, setEditingItem] = useState(null);
  const [unitCost, setUnitCost] = useState("");
  const [reason, setReason] = useState("");
  const pageSize = 10;

  const loadInventory = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await inventoryService.getInventory({ page, limit: pageSize, search: query, includeCatalog: true });
      setRecords(response.data?.data || []);
      setPagination(response.data?.pagination || { total: 0, pages: 1 });
    } catch (loadError) {
      setError(loadError.response?.data?.message || "Unable to load inventory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    inventoryService.getInventory({ page, limit: pageSize, search: query, includeCatalog: true })
      .then((response) => {
        if (!active) return;
        setRecords(response.data?.data || []);
        setPagination(response.data?.pagination || { total: 0, pages: 1 });
        setError("");
      })
      .catch((loadError) => {
        if (active) setError(loadError.response?.data?.message || "Unable to load inventory.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, query]);

  const updateUnitCost = async (event) => {
    event.preventDefault();
    if (!editingItem) return;
    setLoading(true);
    setError("");
    try {
      await inventoryService.updateUnitCost(editingItem.item._id, Number(unitCost), reason.trim());
      setNotice(`Unit cost updated for ${editingItem.item.name}.`);
      setEditingItem(null);
      setReason("");
      await loadInventory();
    } catch (updateError) {
      setError(updateError.response?.data?.message || "Unable to update unit cost.");
      setLoading(false);
    }
  };

  const exportInventory = () => {
    const rows = records.map((entry) => [entry.item?.code, entry.item?.name, entry.item?.category?.name, entry.location, entry.quantityOnHand, entry.item?.unit, entry.item?.unitCost]);
    const csv = [["Code", "Item", "Category", "Location", "Quantity", "Unit", "Unit Cost"], ...rows]
      .map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "property-admin-inventory.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return <div className="w-full max-w-none space-y-5 p-5 lg:p-8">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold text-emerald-700">Dashboard / Inventory Overview</p><h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">Inventory Overview</h2><p className="mt-1 text-[11px] text-slate-500">Live stock records, current values, and item locations.</p></div><div className="flex gap-2"><button type="button" onClick={() => void loadInventory()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />Refresh</button><button type="button" onClick={exportInventory} disabled={!records.length} className="inline-flex items-center gap-2 rounded-lg bg-[#004d25] px-3 py-2 text-[11px] font-bold text-white disabled:opacity-50"><Download className="h-3.5 w-3.5" />Export page</button></div></header>
    {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">{notice}</p>}
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{error}</p>}
    <section className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-[10px] font-bold text-slate-500">Matching records</p><p className="mt-2 text-2xl font-black">{pagination.total}</p></div><div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-[10px] font-bold text-amber-700">Low stock on this page</p><p className="mt-2 text-2xl font-black">{records.filter((entry) => Number(entry.quantityOnHand || 0) <= Number(entry.reorderLevel || 0)).length}</p></div><div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-[10px] font-bold text-red-700">Out of stock on this page</p><p className="mt-2 text-2xl font-black">{records.filter((entry) => Number(entry.quantityOnHand || 0) <= 0).length}</p></div></section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><label className="relative min-w-[240px] flex-1 text-xs font-bold">Search inventory<input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Item name or code" className="mt-1.5 h-9 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-emerald-600" /></label><span className="text-xs text-slate-500">{pagination.total} matching items</span></div><div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs"><thead className="bg-slate-50 text-slate-600"><tr>{["Item", "Code", "Category", "Location", "Quantity", "Reorder level", "Unit cost", "Action"].map((heading) => <th key={heading} className="px-3 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{loading ? <tr><td colSpan="8" className="px-3 py-10 text-center text-slate-500">Loading inventory...</td></tr> : records.length ? records.map((entry) => { const item = entry.item || {}; const quantity = Number(entry.quantityOnHand || 0); const reorder = Number(entry.reorderLevel || 0); const status = quantity <= 0 ? "Out of stock" : quantity <= reorder ? "Low stock" : "In stock"; return <tr key={item._id} className="border-t border-slate-100"><td className="px-3 py-3 font-semibold">{item.name || "Unnamed item"}</td><td className="px-3 py-3">{item.code || "-"}</td><td className="px-3 py-3">{item.category?.name || "Uncategorized"}</td><td className="px-3 py-3">{entry.location || "Unassigned"}</td><td className="px-3 py-3 font-bold">{quantity} {item.unit || ""}</td><td className="px-3 py-3">{reorder}</td><td className="px-3 py-3">{Number(item.unitCost || 0).toLocaleString()} ETB</td><td className="px-3 py-3"><button type="button" onClick={() => { setEditingItem(entry); setUnitCost(String(item.unitCost || "")); setReason(""); }} className="rounded-md border border-emerald-200 px-2.5 py-1.5 font-bold text-emerald-800 hover:bg-emerald-50">Update cost</button><span className={`ml-2 rounded px-2 py-1 font-bold ${status === "In stock" ? "bg-emerald-50 text-emerald-700" : status === "Low stock" ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700"}`}>{status}</span></td></tr>; }) : <tr><td colSpan="8" className="px-3 py-10 text-center text-slate-500">No inventory items match this search.</td></tr>}</tbody></table></div><DashboardPagination page={page} pageCount={Math.max(1, pagination.pages || 1)} total={pagination.total || 0} pageSize={pageSize} onPageChange={setPage} /></section>
    {editingItem && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onClick={() => setEditingItem(null)}><form onSubmit={updateUnitCost} className="w-full max-w-md space-y-4 rounded-xl bg-white p-5 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="inventory-cost-title" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase text-emerald-700">Inventory update</p><h3 id="inventory-cost-title" className="mt-1 text-lg font-extrabold">Update unit cost</h3><p className="mt-1 text-xs text-slate-500">{editingItem.item?.name}</p></div><button type="button" onClick={() => setEditingItem(null)} aria-label="Close cost editor" className="rounded p-1 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button></div><label className="block text-xs font-bold">Unit cost (ETB)<input type="number" min="0" step="0.01" required value={unitCost} onChange={(event) => setUnitCost(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label><label className="block text-xs font-bold">Reason<input required value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label><div className="flex justify-end gap-2"><button type="button" onClick={() => setEditingItem(null)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold">Cancel</button><button type="submit" disabled={loading} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{loading ? "Saving..." : "Save cost"}</button></div></form></div>}
  </div>;
}

function PropertyAdminItemsView({ onNavigate }) {
  return <MasterDataManagementView kind="items" onNavigate={onNavigate} />;
}

void LegacyPropertyAdminItemsView;

function PropertyAdminProfileView({ displayName }) {
  const { user, login } = useAuth();
  const { notifications: profileNotifications, loading: activityLoading, error: activityError } = useNotifications({ limit: 5 });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);
  const [profilePhoto, setProfilePhoto] = useState(() => user?.profilePhoto || "");
  const [profile, setProfile] = useState(() => ({
    name: user?.name || displayName || "",
    email: user?.email || "",
    phone: user?.phone || "",
    department: user?.department || "",
    campus: user?.campus || "",
  }));
  const { language, setLanguage } = useLanguage();
  const { darkMode, setDarkMode } = useDarkMode();
  const [emailNotifications, setEmailNotifications] = useState(Boolean(user?.notificationPreferences?.email));
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const initials = (profile.name || "PA")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "PA";
  const theme = darkMode ? "Dark" : "Light";
  const updateLanguage = (value) => {
    setLanguage(value === "Amharic" ? "am" : "en");
    setNotice(`${value} language selected.`);
  };
  const updateTheme = (value) => {
    setDarkMode(value === "Dark");
    setNotice(`${value} theme selected.`);
  };
  const updateField = (field) => (event) => {
    setProfile((current) => ({ ...current, [field]: event.target.value }));
    setError("");
    setNotice("");
  };
  const saveProfile = async () => {
    if (profile.name.trim().length < 2 || !profile.email.trim()) {
      setError("Enter a name and email address before saving.");
      return;
    }
    const phoneError = validateEthiopianPhone(profile.phone);
    if (phoneError) {
      setError(phoneError);
      return;
    }
    if (profile.department && !DEPARTMENTS.includes(profile.department) && profile.department !== user?.department) {
      setError("Choose a valid department.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updates = {
        name: profile.name.trim(),
        email: profile.email.trim(),
        phone: normalizeEthiopianPhone(profile.phone),
        campus: profile.campus.trim(),
      };
      if (profile.department && DEPARTMENTS.includes(profile.department)) updates.department = profile.department.trim();
      const response = await authService.updateProfile(updates);
      if (!response.data?.data) throw new Error("The server did not return the updated profile.");
      login(response.data.data);
      setProfile((current) => ({ ...current, phone: normalizeEthiopianPhone(current.phone) }));
      setEditing(false);
      setNotice("Profile information saved to your account.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Unable to save profile information.");
    } finally {
      setSaving(false);
    }
  };
  const updateEmailNotifications = async (value) => {
    setError("");
    try {
      const response = await authService.updateProfile({
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        notificationPreferences: { email: value },
      });
      if (!response.data?.data) throw new Error("The server did not return updated notification preferences.");
      login(response.data.data);
      setEmailNotifications(value);
      setNotice(`Email notifications ${value ? "enabled" : "disabled"} for your account.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Unable to save notification preferences.");
    }
  };
  const handlePhotoSelection = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError(file.size > 2 * 1024 * 1024 ? "Profile photo must be smaller than 2 MB." : "Please choose a valid image file for your profile photo.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const imageData = String(reader.result || "");
      setSaving(true);
      setError("");
      try {
        const updatedUser = await authService.updateProfilePhoto(user, imageData);
        login(updatedUser);
        setProfilePhoto(updatedUser.profilePhoto || imageData);
        window.dispatchEvent(new Event("bdu:property-admin-photo-updated"));
        setNotice("Profile photo saved to your account.");
      } catch (requestError) {
        setError(requestError.response?.data?.message || requestError.message || "Unable to save the profile photo.");
      } finally {
        setSaving(false);
        event.target.value = "";
      }
    };
    reader.onerror = () => {
      setError("Unable to read the selected image. Please try another photo.");
      event.target.value = "";
    };
    reader.readAsDataURL(file);
  };
  return (
    <div className="w-full max-w-none space-y-5 p-5 lg:p-8">
      <div>
        <p className="text-xs font-bold text-emerald-700">
          Dashboard <span className="px-1 text-slate-400">›</span> Profile
        </p>
        <h2 className="mt-1 text-2xl font-extrabold text-[#004d25]">Profile</h2>
        <p className="mt-1 text-[11px] text-slate-500">
          Manage your Property Administrator account and preferences.
        </p>
      </div>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Full Name"
          value={profile.name || "Not set"}
          subtitle="Signed-in account"
          icon={UserRound}
          tone="text-blue-600"
        />
        <StatCard
          title="Department"
          value={profile.department || "Not set"}
          subtitle={profile.campus || "Campus not set"}
          icon={BriefcaseIcon}
          tone="text-purple-600"
        />
        <StatCard
          title="Employee ID"
          value={user?.employeeId || "Not assigned"}
          subtitle={user?.createdAt ? `Joined ${new Date(user.createdAt).toLocaleDateString()}` : "Join date unavailable"}
          icon={ClipboardCheck}
          tone="text-emerald-600"
        />
        <StatCard
          title="Account Status"
          value={user?.status || (user?.isActive ? "Active" : "Unknown")}
          subtitle="Current account status"
          icon={ShieldAlert}
          tone="text-amber-600"
        />
      </section>
      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.85fr)]">
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <h3 className="flex items-center gap-2 text-sm font-extrabold">
              <UserRound className="h-4 w-4 text-emerald-700" />
              Profile Information
            </h3>
            <button
              type="button"
              disabled={saving}
              onClick={() => (editing ? saveProfile() : setEditing(true))}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50"
            >
              {editing ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Edit3 className="h-3.5 w-3.5" />
              )}
              {saving ? "Saving..." : editing ? "Save Profile" : "Edit Profile"}
            </button>
          </div>
          <div className="grid gap-6 p-5 md:grid-cols-[150px_minmax(0,1fr)]">
            <div className="text-center">
              <div className="mx-auto flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-4 border-emerald-200 bg-gradient-to-br from-emerald-100 to-emerald-50 shadow-sm">
                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                      alt={`${profile.name || displayName} profile`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-4xl font-extrabold text-emerald-800">
                    {initials}
                  </span>
                )}
              </div>
              <p className="mt-3 text-sm font-extrabold">{profile.name || displayName}</p>
              <span className="text-[10px] text-slate-500">
                Property Administrator
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoSelection}
                className="hidden"
              />
              <button
                type="button"
                disabled={saving}
                onClick={() => fileInputRef.current?.click()}
                className="mx-auto mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                <Camera className="h-3.5 w-3.5" />
                Change Photo
              </button>
            </div>
            <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {[
                { label: "Full Name", value: profile.name, field: "name" },
                { label: "Role", value: "Property Administrator" },
                { label: "Email Address", value: profile.email, field: "email" },
                { label: "Department", value: profile.department, field: "department" },
                { label: "Phone Number", value: profile.phone, field: "phone" },
                { label: "Campus", value: profile.campus, field: "campus" },
                { label: "Employee ID", value: user?.employeeId || "Not assigned" },
                { label: "Status", value: user?.status || (user?.isActive ? "Active" : "Unknown") },
              ].map(({ label, value, field }) => (
                <label
                  key={label}
                  className="text-[10px] font-bold text-slate-500"
                >
                  {label}
                  {editing && field ? (
                    field === "department" ? (
                      <select value={profile.department} onChange={updateField(field)} disabled={saving} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-800 outline-none focus:border-emerald-500 disabled:bg-slate-50">
                        {profile.department && !DEPARTMENTS.includes(profile.department) && <option value={profile.department}>{profile.department} (unchanged)</option>}
                        {!profile.department && <option value="">Not set</option>}
                        {DEPARTMENTS.map((department) => <option key={department}>{department}</option>)}
                      </select>
                    ) : <input
                        type={field === "email" ? "email" : "text"}
                        value={profile[field]}
                        onChange={updateField(field)}
                        disabled={saving}
                        required={field === "name" || field === "email"}
                        className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-800 outline-none focus:border-emerald-500 disabled:bg-slate-50"
                      />
                  ) : (
                    <span className="mt-1.5 block text-[11px] font-semibold text-slate-800">
                      {value}
                    </span>
                  )}
                </label>
              ))}
            </div>
            {editing && (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setProfile({
                      name: user?.name || "",
                      email: user?.email || "",
                      phone: user?.phone || "",
                      department: user?.department || "",
                      campus: user?.campus || "",
                    });
                    setEditing(false);
                    setError("");
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600 disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-extrabold">
              <Shield className="h-4 w-4 text-purple-700" />
              Security Information
            </h3>
            <div className="mt-4 divide-y divide-slate-100 text-[11px]">
              <div className="flex items-center justify-between py-3">
                <span>Password</span>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event('bdu:open-password-change'))}
                  className="inline-flex items-center gap-1 rounded-lg border border-purple-200 px-3 py-1.5 text-[10px] font-bold text-purple-700"
                >
                  <KeyRound className="h-3 w-3" />
                  Change Password
                </button>
              </div>
              <div className="flex justify-between py-3">
                <span>Account status</span>
                <span>{user?.status || (user?.isActive ? "Active" : "Unknown")}</span>
              </div>
              <div className="flex justify-between py-3">
                <span>Employee ID</span>
                <span>{user?.employeeId || "Not assigned"}</span>
              </div>
            </div>
          </section>
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-extrabold">
              <History className="h-4 w-4 text-purple-700" />
              Recent Notifications
            </h3>
            <div className="mt-3 divide-y divide-slate-100 text-[10px]">
              {activityLoading ? <p className="py-3 text-slate-500">Loading recent notifications...</p> : activityError ? <p role="alert" className="py-3 text-rose-700">Recent notifications could not be loaded.</p> : profileNotifications.length ? profileNotifications.map((notification) => (
                <div
                  key={notification._id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <span className="font-semibold text-slate-700">
                    {notification.title}
                  </span>
                  <time className="whitespace-nowrap text-slate-500">
                    {new Date(notification.createdAt).toLocaleString()}
                  </time>
                </div>
              )) : <p className="py-3 text-slate-500">No recent notifications.</p>}
            </div>
          </section>
        </div>
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-extrabold">Preferences</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <label className="text-[10px] font-bold text-slate-600">
            <span className="flex items-center gap-2">
              <Globe className="h-3.5 w-3.5 text-blue-600" />
              Language
            </span>
            <select
              value={language === "am" ? "Amharic" : "English"}
              onChange={(event) => updateLanguage(event.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"
            >
              <option>English</option>
              <option>Amharic</option>
            </select>
          </label>
          <label className="text-[10px] font-bold text-slate-600">
            <span className="flex items-center gap-2">
              <Palette className="h-3.5 w-3.5 text-purple-600" />
              Theme
            </span>
            <select
              value={theme}
              onChange={(event) => updateTheme(event.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"
            >
              <option>Light</option>
              <option>Dark</option>
            </select>
          </label>
          <div className="text-[10px] font-bold text-slate-600">
            <span className="flex items-center gap-2">
              <Bell className="h-3.5 w-3.5 text-emerald-600" />
              Notifications
            </span>
            <button
              type="button"
              onClick={() => updateEmailNotifications(!emailNotifications)}
              aria-pressed={emailNotifications}
              className={`mt-2 flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-[11px] ${emailNotifications ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500"}`}
            >
              Email notifications{" "}
              <span
                className={`h-4 w-7 rounded-full p-0.5 ${emailNotifications ? "bg-emerald-600" : "bg-slate-300"}`}
              >
                <span
                  className={`block h-3 w-3 rounded-full bg-white transition ${emailNotifications ? "ml-3" : ""}`}
                />
              </span>
            </button>
          </div>
        </div>
      </section>
      {notice && (
        <p
          className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-700"
          role="status"
        >
          {notice}
        </p>
      )}
      {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700" role="alert">{error}</p>}
    </div>
  );
}

function PropertyAdminSettingsView({ onNavigate }) {
  return <div className="property-admin-settings-content"><PropertyAdminSettingsWorkspace onNavigate={onNavigate} /></div>;
}

function BriefcaseIcon({ className }) {
  return (
    <span
      className={`inline-block rounded border-2 border-current ${className || ""}`}
      aria-hidden="true"
    />
  );
}

function PropertyAdminProfileShell({ displayName, onNavigate, view = "Profile", pendingCount = 0, recentRequests = [] }) {
  return (
    <div className="property-admin-shell flex min-h-screen bg-[#fbfdfc] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#004d25] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === "Profile" ? "bg-[#2563eb] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
              {label === "Approved Requests" && (
                <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[10px]">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <PropertyAdminTopbar
          displayName={displayName}
          onNavigate={onNavigate}
          title={view === "Settings" ? "System Settings" : view}
          recentRequests={recentRequests}
        />
        {view === "Settings" ? <PropertyAdminSettingsView onNavigate={onNavigate} /> : <PropertyAdminProfileView displayName={displayName} />}
      </main>
    </div>
  );
}

function PropertyAdminSettingsShell({ displayName, onNavigate, recentRequests = [] }) {
  return <PropertyAdminProfileShell displayName={displayName} onNavigate={onNavigate} view="Settings" recentRequests={recentRequests} />;
}

function PropertyAdminAssignShell({ displayName, onNavigate, recentRequests = [] }) {
  return (
    <div className="property-admin-shell flex min-h-screen bg-[#fbfdfc] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#004d25] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === "Assign to Storekeeper" ? "bg-[#2563eb] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <PropertyAdminTopbar
          displayName={displayName}
          onNavigate={onNavigate}
          title="Assign to Storekeeper"
          recentRequests={recentRequests}
        />
        <PropertyAdminRequestWorkflow mode="assign" />
      </main>
    </div>
  );
}

function PropertyAdminInventoryShell({ displayName, onNavigate, recentRequests = [] }) {
  return (
    <div className="property-admin-shell flex min-h-screen bg-[#fbfdfc] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#004d25] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === "Inventory Overview" ? "bg-[#2563eb] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <PropertyAdminTopbar
          displayName={displayName}
          onNavigate={onNavigate}
          title="Inventory Overview"
          recentRequests={recentRequests}
        />
        <PropertyAdminInventoryView />
      </main>
    </div>
  );
}

function PropertyAdminItemsShell({ displayName, onNavigate, recentRequests = [] }) {
  return (
    <div className="property-admin-shell flex min-h-screen bg-[#fbfdfc] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#004d25] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === "Items Management" ? "bg-[#2563eb] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <PropertyAdminTopbar
          displayName={displayName}
          onNavigate={onNavigate}
          title="Items Management"
          recentRequests={recentRequests}
        />
        <PropertyAdminItemsView onNavigate={onNavigate} />
      </main>
    </div>
  );
}

function PropertyAdminCategoriesShell({ displayName, onNavigate, recentRequests = [] }) {
  return (
    <div className="property-admin-shell flex min-h-screen bg-[#fbfdfc] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#004d25] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white p-1">
            <img src={bduLogo} alt="BDU logo" className="h-full w-full object-contain" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Property Administration</p>
          </div>
        </div>
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button key={label} type="button" onClick={() => onNavigate(label)} aria-current={label === "Categories" ? "page" : undefined} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === "Categories" ? "bg-[#2563eb] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}>
              <Icon className="h-4 w-4 shrink-0" />{label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1"><PropertyAdminTopbar displayName={displayName} onNavigate={onNavigate} title="Categories" recentRequests={recentRequests} /><CategoriesManagementView /></main>
    </div>
  );
}

function PropertyAdminApprovedShell({ displayName, onNavigate, recentRequests = [] }) {
  return (
    <div className="property-admin-shell flex min-h-screen bg-[#fbfdfc] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#004d25] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === "Approved Requests" ? "bg-[#2563eb] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <PropertyAdminTopbar
          displayName={displayName}
          onNavigate={onNavigate}
          title="Approved Requests"
          recentRequests={recentRequests}
        />
        <PropertyAdminApprovedView onNavigate={onNavigate} />
      </main>
    </div>
  );
}

function PropertyAdminLocationsShell({ displayName, onNavigate, recentRequests = [] }) {
  return (
    <div className="property-admin-shell flex min-h-screen bg-[#fbfdfc] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#004d25] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === "Locations" ? "bg-[#2563eb] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <PropertyAdminTopbar
          displayName={displayName}
          onNavigate={onNavigate}
          title="Locations"
          recentRequests={recentRequests}
        />
        <MasterDataManagementView kind="locations" onNavigate={onNavigate} />
      </main>
    </div>
  );
}

function PropertyAdminAuditShell({ displayName, onNavigate, recentRequests = [] }) {
  return (
    <div className="property-admin-shell flex min-h-screen bg-[#fbfdfc] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#004d25] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === "Audit Logs" ? "bg-[#2563eb] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <PropertyAdminTopbar
          displayName={displayName}
          onNavigate={onNavigate}
          title="Audit Logs"
          recentRequests={recentRequests}
        />
        <PropertyAdminAuditActivity />
      </main>
    </div>
  );
}

function PropertyAdminAuthorizeShell({ displayName, onNavigate, recentRequests = [] }) {
  return (
    <div className="property-admin-shell flex min-h-screen bg-[#fbfdfc] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#004d25] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === "Authorize Requests" ? "bg-[#2563eb] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <PropertyAdminTopbar
          displayName={displayName}
          onNavigate={onNavigate}
          title="Authorize Requests"
          recentRequests={recentRequests}
        />
        <PropertyAdminRequestWorkflow mode="authorize" />
      </main>
    </div>
  );
}

function PropertyAdminNotificationsShell({
  displayName,
  onNavigate,
  recentRequests = [],
}) {
  return (
    <div className="property-admin-shell flex min-h-screen bg-[#fbfdfc] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#004d25] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === "Notifications" ? "bg-[#2563eb] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <PropertyAdminTopbar
          displayName={displayName}
          onNavigate={onNavigate}
          title="Notifications"
          recentRequests={recentRequests}
        />
        <PropertyAdminNotificationsView onNavigate={onNavigate} />
      </main>
    </div>
  );
}

function PropertyAdminReportsShell({ displayName, onNavigate, section = "Reports", children, recentRequests = [] }) {
  return (
    <div className="property-admin-shell flex min-h-screen bg-[#fbfdfc] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#004d25] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${label === section ? "bg-[#2563eb] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <PropertyAdminTopbar
          displayName={displayName}
          onNavigate={onNavigate}
          title={section}
          recentRequests={recentRequests}
        />
        {children || <PropertyAdminLiveReports />}
      </main>
    </div>
  );
}

void PropertyAdminAuthorizeView;
void PropertyAdminAssignView;

function PropertyAdminHome({
  displayName,
  profilePhoto,
  totals,
  recentRequests,
  notifications,
  notificationsLoading,
  notificationsError,
  unreadCount,
  loading,
  refreshing,
  error,
  onRefresh,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onNavigate,
  onLogout,
}) {
  const { language } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef(null);
  const notificationsTriggerRef = useRef(null);
  const allRequests = recentRequests || [];
  const [requestPage, setRequestPage] = useState(1);
  const pageSize = 5;
  const pageCount = Math.max(1, Math.ceil(allRequests.length / pageSize));
  const currentPage = Math.min(requestPage, pageCount);
  const requests = allRequests.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const total = totals.approved || 0;
  const authorized = totals.authorized || 0;
  const assigned = totals.assigned || 0;
  const pendingAuthorization = Math.max(total - authorized, 0);
  const authorizationPercent = total ? Math.min(100, Math.round((authorized / total) * 100)) : 0;
  const closeMobile = () => setMobileOpen(false);
  const navigate = (label) => { closeMobile(); onNavigate(label); };
  const toggleSidebar = () => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      setSidebarCollapsed((collapsed) => !collapsed);
      return;
    }
    setMobileOpen((open) => !open);
  };
  useEffect(() => {
    if (!notificationsOpen) return undefined;
    const handlePointerDown = (event) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) setNotificationsOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setNotificationsOpen(false);
        notificationsTriggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notificationsOpen]);
  const notificationErrorMessage = notificationsError?.response?.data?.message
    || (notificationsError ? "Unable to sync notifications. Check your connection and retry." : "");
  const notificationLocale = language === "am" ? "am-ET" : "en-ET";
  const metricsUnavailable = loading || Boolean(error);
  const statusRows = [
    { label: "Approved", value: metricsUnavailable ? null : total, tone: "bg-blue-500" },
    { label: "Authorized", value: metricsUnavailable ? null : authorized, tone: "bg-emerald-500" },
    { label: "Assigned", value: metricsUnavailable ? null : assigned, tone: "bg-amber-500" },
  ];
  const recentRequestEmpty = loading
    ? <AdminEmpty icon={RefreshCw} title="Loading recent requests" message="Fetching the latest request activity from the database." />
    : error
      ? <AdminEmpty icon={ShieldAlert} title="Recent requests unavailable" message="Live request data could not be loaded." action="Retry" onAction={onRefresh} />
      : <AdminEmpty icon={ClipboardCheck} title="No recent requests" message="Live requests will appear here when they enter the property workflow." action="Open authorization" onAction={() => navigate("Authorize Requests")} />;

  return (
    <div className="property-admin-home flex min-h-screen bg-[#f4f8f6] text-slate-900">
      <aside className={`property-admin-sidebar hidden shrink-0 flex-col text-white transition-[width] duration-200 lg:flex ${sidebarCollapsed ? "w-20" : "w-64"}`}><PropertyAdminNav active="Dashboard" totals={totals} unreadCount={unreadCount} onNavigate={navigate} onLogout={onLogout} collapsed={sidebarCollapsed} /></aside>
      {mobileOpen && <div className="fixed inset-0 z-50 bg-slate-950/40 lg:hidden" role="presentation" onClick={closeMobile}><aside className="property-admin-sidebar flex h-full min-h-0 w-72 flex-col p-4 text-white shadow-2xl" onClick={(event) => event.stopPropagation()}><div className="flex shrink-0 items-center justify-between border-b border-white/15 pb-4"><span className="text-sm font-black">Property Admin</span><button type="button" onClick={closeMobile} className="rounded-lg p-2 hover:bg-white/10" aria-label="Close navigation"><X className="h-5 w-5" /></button></div><PropertyAdminNav active="Dashboard" totals={totals} unreadCount={unreadCount} onNavigate={navigate} onLogout={onLogout} compact /></aside></div>}
      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex min-h-[76px] flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-blue-100/80 bg-white/90 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-8 xl:flex-nowrap">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={toggleSidebar} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label={sidebarCollapsed ? "Expand navigation" : "Toggle navigation"} title={sidebarCollapsed ? "Expand navigation" : "Toggle navigation"}>
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="hidden text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-700 sm:block">Operations control center</p>
              <h1 className="truncate text-lg font-black tracking-tight text-slate-950 sm:text-xl">Good morning, {displayName.split(" ")[0]}</h1>
              <p className="truncate text-xs text-slate-500">Manage authorization, assignment, and stock readiness.</p>
            </div>
          </div>
          <div className="order-3 w-full xl:order-none xl:min-w-[220px] xl:flex-1">
            <PropertyAdminSearch onNavigate={navigate} requests={allRequests} />
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden sm:block"><RequesterHeaderClock /></div>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing || loading || notificationsLoading}
              aria-label={refreshing ? "Refreshing live dashboard data" : "Refresh live dashboard data"}
              title="Refresh dashboard and notifications"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-emerald-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-60 sm:h-12 sm:w-12"
            >
              <RefreshCw className={`h-4 w-4 sm:h-5 sm:w-5 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <div className="relative" ref={notificationsRef}>
              <button
                type="button"
                ref={notificationsTriggerRef}
                onClick={() => setNotificationsOpen((current) => !current)}
                aria-expanded={notificationsOpen}
                aria-haspopup="dialog"
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 sm:h-12 sm:w-12"
              >
                <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
                {unreadCount > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-500 px-1.5 py-0.5 text-center text-[9px] font-black leading-none text-white">{unreadCount > 99 ? "99+" : unreadCount}</span>}
              </button>
              {notificationsOpen && (
                <section role="dialog" aria-label="Recent notifications" className="absolute right-0 top-full z-50 mt-3 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/15">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <div>
                      <h2 className="text-sm font-extrabold text-slate-900">Notifications</h2>
                      <p className="mt-0.5 text-[10px] text-slate-500">{unreadCount} unread from your account</p>
                    </div>
                    {unreadCount > 0 && <button type="button" onClick={onMarkAllNotificationsRead} className="rounded-lg px-2 py-1.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-50">Mark all read</button>}
                  </div>
                  {notificationsError && <div role="alert" className="m-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] font-semibold text-rose-800">{notificationErrorMessage}<button type="button" onClick={onRefresh} className="ml-2 underline">Retry</button></div>}
                  <div className="max-h-[min(24rem,60vh)] overflow-y-auto p-2">
                    {notificationsLoading ? (
                      <div className="space-y-2 p-2" role="status" aria-label="Loading notifications">
                        {[0, 1, 2].map((row) => <div key={row} className="h-14 animate-pulse rounded-xl bg-slate-100" />)}
                      </div>
                    ) : notifications.length ? (
                      notifications.slice(0, 5).map((notification) => (
                        <article key={notification._id} className={`rounded-xl px-3 py-2.5 ${notification.read ? "hover:bg-slate-50" : "bg-emerald-50/70 hover:bg-emerald-50"}`}>
                          <div className="flex items-start gap-2">
                            {!notification.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-label="Unread" />}
                            <button type="button" onClick={() => navigate("Notifications")} className="min-w-0 flex-1 text-left">
                              <span className="block truncate text-xs font-bold text-slate-800">{notification.title || "Notification"}</span>
                              <span className="mt-0.5 line-clamp-2 block text-[10px] leading-4 text-slate-600">{notification.message || "Open notifications to view details."}</span>
                              {notification.createdAt && <time dateTime={notification.createdAt} className="mt-1 block text-[9px] text-slate-400">{new Date(notification.createdAt).toLocaleString(notificationLocale)}</time>}
                            </button>
                            {!notification.read && <button type="button" onClick={() => onMarkNotificationRead(notification._id)} aria-label={`Mark ${notification.title || "notification"} as read`} title="Mark as read" className="rounded-lg p-1.5 text-emerald-700 hover:bg-white"><Check className="h-3.5 w-3.5" /></button>}
                          </div>
                        </article>
                      ))
                    ) : notificationsError ? null : (
                      <div className="px-4 py-8 text-center">
                        <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><Bell className="h-4 w-4" /></span>
                        <p className="mt-2 text-xs font-bold text-slate-700">You’re all caught up</p>
                        <p className="mt-1 text-[10px] text-slate-500">New account notifications will appear here.</p>
                      </div>
                    )}
                  </div>
                  <div className="border-t border-slate-100 p-2">
                    <button type="button" onClick={() => navigate("Notifications")} className="w-full rounded-lg px-3 py-2 text-center text-xs font-bold text-emerald-700 hover:bg-emerald-50">View all notifications</button>
                  </div>
                </section>
              )}
            </div>
            <PropertyAdminAccountMenu displayName={displayName} profilePhoto={profilePhoto} unreadCount={unreadCount} activeView="Dashboard" onNavigate={navigate} onLogout={onLogout} />
          </div>
        </header>
        <div className="w-full max-w-none space-y-6 p-4 sm:p-6 lg:p-10">{error && <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800" role="alert">{error}<button type="button" onClick={onRefresh} className="rounded-lg bg-white px-3 py-2 font-bold shadow-sm">Retry</button></div>}{loading && <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-800" role="status">Loading live operations data...</div>}
          <section className="relative overflow-hidden rounded-[28px] bg-[#062f6f] px-5 py-7 text-white shadow-xl shadow-blue-950/15 sm:px-8 sm:py-9">
            <img src={propertyCampusImage} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-[center_45%] opacity-45" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#06275e] via-[#063b83]/90 to-[#0d6bc0]/45" />
            <div className="absolute right-0 top-0 h-full w-1/2 bg-[radial-gradient(circle_at_70%_30%,rgba(96,165,250,0.35),transparent_62%)]" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-100/20 bg-blue-200/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-100"><Shield className="h-3.5 w-3.5" /> Live operations overview</div>
                <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Keep the store ready to move.</h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-blue-50/85">Authorize approved requests, coordinate storekeeper handoffs, and spot inventory risk before it delays fulfilment.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => navigate("Authorize Requests")} className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-300"><ShieldAlert className="h-4 w-4" /> Review authorization <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-900">{pendingAuthorization}</span></button>
                <button type="button" onClick={() => navigate("Inventory Overview")} className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-white/20"><Warehouse className="h-4 w-4" /> Inventory</button>
              </div>
            </div>
          </section>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <AdminMetric label="Approved requests" value={metricsUnavailable ? "—" : total} detail="Head-approved requests across the workflow" icon={ClipboardCheck} tone="blue" onClick={() => navigate("Approved Requests")} />
            <AdminMetric label="Authorized" value={metricsUnavailable ? "—" : authorized} detail="Cleared for store processing" icon={ShieldCheck} tone="emerald" onClick={() => navigate("Authorize Requests")} />
            <AdminMetric label="Assigned" value={metricsUnavailable ? "—" : assigned} detail="Assigned to storekeepers" icon={Users} tone="amber" onClick={() => navigate("Assign to Storekeeper")} />
            <AdminMetric label="Inventory items" value={metricsUnavailable ? "—" : totals.inventoryItems} detail="Tracked stock records" icon={Package} tone="violet" onClick={() => navigate("Inventory Overview")} />
            <AdminMetric label="Low stock" value={metricsUnavailable ? "—" : totals.lowStock} detail="At or below reorder level" icon={ShieldAlert} tone="rose" onClick={() => navigate("Inventory Overview")} />
          </section>
          <section className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.7fr)]">
            <AdminPanel title="Recent request activity" eyebrow="Live workflow" action="View approved" onAction={() => navigate("Approved Requests")}>
              {requests.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead><tr className="border-b border-slate-100 text-xs font-extrabold uppercase tracking-[0.12em] text-slate-400">{["Request", "Requester", "Department", "Materials", "Status", "Updated"].map((heading) => <th key={heading} className="px-3 py-3 first:pl-0">{heading}</th>)}</tr></thead>
                    <tbody>{requests.slice(0, 6).map((request) => (
                      <tr key={request._id || request.requestId} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                        <td className="px-3 py-4 pl-0 font-black text-slate-800">{request.requestId || request._id?.slice(-8) || "Request"}</td>
                        <td className="px-3 py-4 font-semibold text-slate-700">{request.requester?.name || request.requester?.email || "Unknown requester"}</td>
                        <td className="px-3 py-4 text-slate-600">{request.department || "Not recorded"}</td>
                        <td className="px-3 py-4 text-slate-600">{request.items?.length ?? 0}</td>
                        <td className="px-3 py-4"><Status value={formatRequestStatus(request.status)} /></td>
                        <td className="whitespace-nowrap px-3 py-4 text-slate-500">{request.updatedAt || request.requestDate ? new Date(request.updatedAt || request.requestDate).toLocaleDateString() : "—"}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              ) : recentRequestEmpty}
            </AdminPanel>
            <AdminPanel title="Workflow readiness" eyebrow="Live totals">
              <div className="grid gap-5 sm:grid-cols-[132px_minmax(0,1fr)] sm:items-center">
                <div
                  className="relative mx-auto flex h-32 w-32 items-center justify-center rounded-full"
                  style={{
                    background: metricsUnavailable
                      ? "#e2e8f0"
                      : `conic-gradient(#2563eb 0 ${authorizationPercent}%, #dbeafe ${authorizationPercent}% 100%)`,
                  }}
                  role="img"
                  aria-label={metricsUnavailable ? "Authorization chart unavailable" : `${authorizationPercent}% of approved requests are authorized`}
                >
                  <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white shadow-inner">
                    <strong className="text-2xl font-black text-slate-900">{metricsUnavailable ? "—" : `${authorizationPercent}%`}</strong>
                    <span className="text-[10px] font-semibold text-slate-500">Authorized</span>
                  </div>
                </div>
                <div className="space-y-3">
                  {statusRows.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-3 text-xs">
                      <span className="flex items-center gap-2 font-semibold text-slate-600"><i className={`h-2.5 w-2.5 rounded-full ${row.tone}`} aria-hidden="true" />{row.label}</span>
                      <b className="text-slate-900">{row.value ?? "—"}</b>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
                    <span className="font-semibold text-slate-600">Awaiting authorization</span>
                    <b className="text-amber-700">{metricsUnavailable ? "—" : pendingAuthorization}</b>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-slate-600">Low stock</span>
                    <b className="text-rose-700">{metricsUnavailable ? "—" : totals.lowStock ?? 0}</b>
                  </div>
                </div>
              </div>
            </AdminPanel>
          </section>
          <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.7fr)]"><AdminPanel title="Operational signals" eyebrow="Prioritize the next action"><div className="grid gap-3 sm:grid-cols-3"><QuickAdmin icon={ShieldAlert} label="Authorize requests" detail={`${pendingAuthorization} awaiting review`} tone="emerald" onClick={() => navigate("Authorize Requests")} /><QuickAdmin icon={Users} label="Assign storekeepers" detail={`${assigned} active assignments`} tone="blue" onClick={() => navigate("Assign to Storekeeper")} /><QuickAdmin icon={Warehouse} label="Check inventory" detail={`${totals.lowStock || 0} low-stock items`} tone="amber" onClick={() => navigate("Inventory Overview")} /></div></AdminPanel><AdminPanel title="Quick actions" eyebrow="Common tasks"><div className="space-y-2"><QuickAdmin icon={FileSpreadsheet} label="Open reports" onClick={() => navigate("Reports")} tone="slate" /><QuickAdmin icon={Settings} label="Manage settings" onClick={() => navigate("Settings")} tone="slate" /><QuickAdmin icon={Bell} label="View notifications" detail={`${unreadCount} unread`} onClick={() => navigate("Notifications")} tone="slate" /></div></AdminPanel></section>
          {allRequests.length > pageSize && <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-sm"><span className="text-slate-500">Showing <b className="text-slate-800">{(currentPage - 1) * pageSize + 1}-{Math.min(currentPage * pageSize, allRequests.length)}</b> of <b className="text-slate-800">{allRequests.length}</b> live requests</span><div className="flex items-center gap-2"><button type="button" onClick={() => setRequestPage((page) => Math.max(1, page - 1))} disabled={currentPage === 1} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Previous request page"><ChevronDown className="h-3.5 w-3.5 rotate-90" />Previous</button><span className="min-w-16 text-center text-[11px] font-extrabold text-slate-700">Page {currentPage} of {pageCount}</span><button type="button" onClick={() => setRequestPage((page) => Math.min(pageCount, page + 1))} disabled={currentPage === pageCount} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next request page">Next<ChevronDown className="h-3.5 w-3.5 -rotate-90" /></button></div></div>}
          {!metricsUnavailable && <PropertyAdminSmartPanel pendingRequests={pendingAuthorization} lowStockItems={totals.lowStock} onNavigate={onNavigate} />}
        </div></main>
    </div>
  );
}

function PropertyAdminNav({ active, totals, onNavigate, compact = false, collapsed = false }) {
  return (
    <>
      <div className={`flex items-center gap-3 border-b border-white/15 px-3 py-4 ${collapsed && !compact ? "justify-center px-2" : ""}`}>
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
          <img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" />
        </div>
        {!collapsed && <div>
          <p className="text-[11px] font-black tracking-[0.12em]">BDU Smart Store</p>
          <p className="text-[10px] text-emerald-100">Property operations</p>
        </div>}
      </div>
      <nav className={`${compact ? "py-4" : "py-5"} min-h-0 flex-1 space-y-1 overflow-y-auto ${collapsed && !compact ? "px-2" : ""}`} aria-label="Property Admin navigation">
        {navItems.map(([label, Icon]) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigate(label)}
            aria-label={label}
            title={collapsed && !compact ? label : undefined}
            className={`flex w-full items-center rounded-xl py-3 text-left text-[11px] font-semibold ${collapsed && !compact ? "justify-center px-2" : "gap-3 px-3"} ${active === label ? "bg-[#2563eb] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {(!collapsed || compact) && label}
            {(!collapsed || compact) && label === "Approved Requests" && totals.approved > 0 && <span className="ml-auto rounded-full bg-amber-400 px-2 py-0.5 text-[10px] text-slate-950">{totals.approved}</span>}
          </button>
        ))}
      </nav>
    </>
  );
}

function AdminMetric({ label, value, detail, icon: Icon, tone, onClick }) {
  const tones = { blue: "bg-blue-50 text-blue-700 ring-blue-100", emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100", amber: "bg-amber-50 text-amber-700 ring-amber-100", violet: "bg-violet-50 text-violet-700 ring-violet-100", rose: "bg-rose-50 text-rose-700 ring-rose-100" };
  return <button type="button" onClick={onClick} className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold text-slate-500">{label}</p><p className="mt-3 text-3xl font-black tracking-tight">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div><span className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}><Icon className="h-5 w-5" /></span></div><span className="mt-4 block text-xs font-extrabold text-slate-400 group-hover:text-emerald-700">Open details <ChevronDown className="ml-1 inline h-3 w-3 rotate-[-90deg]" /></span></button>;
}

function AdminPanel({ title, eyebrow, action, onAction, children }) { return <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-start justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-emerald-700">{eyebrow}</p><h2 className="mt-1 text-base font-black tracking-tight">{title}</h2></div>{action && <button type="button" onClick={onAction} className="shrink-0 text-xs font-extrabold text-emerald-700">{action} <ChevronDown className="ml-1 inline h-3.5 w-3.5 rotate-[-90deg]" /></button>}</div>{children}</section>; }
function AdminEmpty({ icon: Icon, title, message, action, onAction }) { return <div className="flex min-h-40 flex-col items-center justify-center text-center"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Icon className="h-5 w-5" /></span><p className="mt-3 text-sm font-black">{title}</p><p className="mt-1 max-w-sm text-xs text-slate-500">{message}</p>{action && <button type="button" onClick={onAction} className="mt-4 rounded-lg bg-emerald-700 px-3 py-2 text-[11px] font-bold text-white">{action}</button>}</div>; }
function QuickAdmin({ icon: Icon, label, detail, tone, onClick }) { const tones = { emerald: "border-emerald-100 bg-emerald-50 text-emerald-800", blue: "border-blue-100 bg-blue-50 text-blue-800", amber: "border-amber-100 bg-amber-50 text-amber-800", slate: "border-slate-200 bg-slate-50 text-slate-700" }; return <button type="button" onClick={onClick} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${tones[tone]}`}><Icon className="h-4 w-4 shrink-0" /><span className="min-w-0"><b className="block truncate text-xs">{label}</b>{detail && <span className="mt-1 block truncate text-xs opacity-75">{detail}</span>}</span></button>; }

export default function PropertyAdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeNav, setActiveNavState] = useState("Dashboard");
  const [sectionRefreshVersion, setSectionRefreshVersion] = useState(0);
  const setActiveNav = (nextNav) => {
    if (nextNav === "Smart Chat") {
      openSmartChatWorkspace();
      return;
    }
    setActiveNavState(nextNav);
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  };
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [dashboardError, setDashboardError] = useState("");
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const dashboardRequestId = useRef(0);
  const {
    notifications,
    unreadCount,
    loading: notificationsLoading,
    error: notificationsError,
    refresh: refreshNotifications,
    markRead: markNotificationRead,
    markAllRead: markAllNotificationsRead,
  } = useNotifications({ limit: 5 });
  const displayName = user?.name || "Property Administrator";
  useEffect(() => {
    const refreshCurrentSection = () => setSectionRefreshVersion((version) => version + 1);
    window.addEventListener("property-admin:refresh-section", refreshCurrentSection);
    return () => window.removeEventListener("property-admin:refresh-section", refreshCurrentSection);
  }, []);
  useEffect(() => {
    let active = true;
    const requestId = ++dashboardRequestId.current;
    dashboardService.propertyAdmin()
      .then(({ data }) => {
        if (active && requestId === dashboardRequestId.current) {
          setDashboard(data.data);
          setDashboardError("");
        }
      })
      .catch((error) => {
        if (active && requestId === dashboardRequestId.current) {
          setDashboardError(error.response?.data?.message || "Unable to load live dashboard data.");
        }
      })
      .finally(() => {
        if (active && requestId === dashboardRequestId.current) setDashboardLoading(false);
      });
    return () => { active = false; };
  }, []);
  const refreshDashboard = async () => {
    const requestId = ++dashboardRequestId.current;
    setRefreshing(true);
    setDashboardError("");
    try {
      const [dashboardResult] = await Promise.allSettled([
        dashboardService.propertyAdmin(),
        refreshNotifications(),
      ]);
      if (requestId !== dashboardRequestId.current) return;
      if (dashboardResult.status === "fulfilled") {
        setDashboard(dashboardResult.value.data.data);
      } else {
        setDashboardError(dashboardResult.reason.response?.data?.message || "Unable to refresh live dashboard data.");
      }
    } finally {
      if (requestId === dashboardRequestId.current) setRefreshing(false);
      setDashboardLoading(false);
    }
  };
  const handleMarkNotificationRead = async (id) => {
    try {
      await markNotificationRead(id);
      return true;
    } catch {
      return false;
    }
  };
  const handleMarkAllNotificationsRead = async () => {
    try {
      await markAllNotificationsRead();
    } catch {
      // The notification hook exposes the failure to the dropdown.
    }
  };
  const propertyTotals = dashboard?.totals || {};
  const pendingPropertyRequests = Math.max((propertyTotals.approved || 0) - (propertyTotals.authorized || 0), 0);
  const handleLogout = () => {
    logout();
    navigate("/login");
  };
  if (activeNav === "Profile")
    return (
      <PropertyAdminProfileShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
        pendingCount={propertyTotals.approved ?? 0}
      />
    );
  if (activeNav === "Settings")
    return (
      <PropertyAdminSettingsShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
      />
    );
  if (activeNav === "Authorize Requests")
    return (
      <PropertyAdminAuthorizeShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
      />
    );
  if (activeNav === "Approved Requests")
    return (
      <PropertyAdminApprovedShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
      />
    );
  if (activeNav === "Assign to Storekeeper")
    return (
      <PropertyAdminAssignShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
      />
    );
  if (activeNav === "Inventory Overview")
    return (
      <PropertyAdminInventoryShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
      />
    );
  if (activeNav === "Locations")
    return (
      <PropertyAdminLocationsShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
      />
    );
  if (activeNav === "Items Management")
    return (
      <PropertyAdminItemsShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
      />
    );
  if (activeNav === "Categories")
    return (
      <PropertyAdminCategoriesShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
      />
    );
  if (activeNav === "Audit Logs")
    return (
      <PropertyAdminAuditShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
      />
    );
  if (activeNav === "Notifications")
    return (
      <PropertyAdminNotificationsShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
      />
    );
  if (activeNav === "Reports")
    return (
      <PropertyAdminReportsShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
      />
    );
  if (activeNav === "Stock Edit Approvals")
    return (
      <PropertyAdminReportsShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
        section="Stock Edit Approvals"
      >
        <InventoryAdjustmentWorkflow embedded />
      </PropertyAdminReportsShell>
    );
  if (activeNav === "Loss Reports")
    return (
      <PropertyAdminReportsShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
        section="Loss Reports"
      >
        <MaterialLossReportsPage embedded />
      </PropertyAdminReportsShell>
    );
  if (activeNav === "Request Tracking")
    return (
      <PropertyAdminReportsShell
        key={sectionRefreshVersion}
        displayName={displayName}
        onNavigate={setActiveNav}
        recentRequests={dashboard?.recentRequests || []}
        onLogout={handleLogout}
        section="Request Tracking"
      >
        <MaterialRequestTracking />
      </PropertyAdminReportsShell>
    );
  if (activeNav === "Dashboard")
    return (
      <PropertyAdminHome
        displayName={displayName}
        profilePhoto={user?.profilePhoto || ""}
        totals={propertyTotals}
        recentRequests={dashboard?.recentRequests}
        notifications={notifications}
        notificationsLoading={notificationsLoading}
        notificationsError={notificationsError}
        loading={dashboardLoading}
        refreshing={refreshing}
        error={dashboardError}
        unreadCount={unreadCount}
        onRefresh={refreshDashboard}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        onNavigate={setActiveNav}
        onLogout={handleLogout}
      />
    );
  return (
    <div className="property-admin-shell flex min-h-screen bg-[#fbfdfc] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#004d25] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-3 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[11px] font-bold">BDU Smart Store</p>
            <p className="text-[10px] text-emerald-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => setActiveNav(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-semibold ${activeNav === label ? "bg-[#2563eb] text-white shadow-sm" : "text-emerald-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
              {label === "Approved Requests" && (
                <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[10px]">
                  {pendingPropertyRequests}
                </span>
              )}
              {label === "Notifications" && (
                <span className="ml-auto rounded-full bg-[#2f9e52] px-2 py-0.5 text-[10px]">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={handleLogout}
          className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold text-white hover:text-emerald-200"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </aside>
      <main className="min-w-0 flex-1">
        <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8">
          <div className="flex items-center gap-4">
            <Menu className="h-5 w-5" />
            <div>
              <h1 className="text-xl font-extrabold text-[#004d25]">
                {activeNav === "Dashboard"
                  ? "Property Administrator Dashboard"
                  : activeNav}
              </h1>
              <p className="text-[11px] text-slate-500">
                Welcome back, {displayName}!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-5">
            <div className="hidden items-center gap-2 text-[10px] sm:flex">
              <CalendarDays className="h-4 w-4" />
              <b>{new Date().toLocaleDateString()}</b>
              <span className="text-slate-400">Live</span>
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((value) => !value)}
                className="relative rounded-lg p-1.5 hover:bg-slate-100"
                aria-label="Open notifications"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                  {dashboardLoading ? "..." : unreadCount}
                </span>
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 top-10 z-20 w-64 rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-xl">
                  <p className="font-bold">Notifications</p>
                  <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-slate-600">
                    {dashboardLoading ? "Loading live notifications..." : `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"} require${unreadCount === 1 ? "s" : ""} attention.`}
                  </p>
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(false)}
                    className="mt-2 text-emerald-700"
                  >
                    Mark as read
                  </button>
                </div>
              )}
            </div>
            <div className="relative border-l border-slate-200 pl-4">
              <button
                type="button"
                onClick={() => setProfileOpen((value) => !value)}
                className="flex items-center gap-2 rounded-lg p-1 hover:bg-slate-100"
              >
                <PropertyAdminProfileAvatar name={displayName} className="h-9 w-9" />
                <div className="hidden text-left text-[10px] sm:block">
                  <p className="font-bold">{displayName}</p>
                  <p className="text-slate-500">Property Administrator</p>
                </div>
                <ChevronDown className="h-4 w-4" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-12 z-20 w-40 rounded-xl border border-slate-200 bg-white p-2 text-xs shadow-xl">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-slate-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
          {dashboardError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{dashboardError}</p>}
          {dashboardLoading && <p className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-700">Loading live Property Administration data...</p>}
          <PropertyAdminSmartPanel
            pendingRequests={propertyTotals.authorized ?? 0}
            lowStockItems={propertyTotals.lowStock ?? 0}
            onNavigate={setActiveNav}
          />
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard
              title="Approved Requests"
              value={propertyTotals.approved ?? 0}
              subtitle="This Month"
              icon={ClipboardCheck}
              tone="text-emerald-600"
            />
            <StatCard
              title="Authorized Requests"
              value={propertyTotals.authorized ?? 0}
              subtitle="This Month"
              icon={ShieldAlert}
              tone="text-amber-600"
            />
            <StatCard
              title="Assigned to Storekeeper"
              value={propertyTotals.assigned ?? 0}
              subtitle="This Month"
              icon={Users}
              tone="text-blue-600"
            />
            <StatCard
              title="Inventory Items"
              value={propertyTotals.inventoryItems ?? 0}
              subtitle="Total Items"
              icon={Package}
              tone="text-purple-600"
            />
            <StatCard
              title="Low Stock Items"
              value={propertyTotals.lowStock ?? 0}
              subtitle="Needs Attention"
              icon={X}
              tone="text-red-600"
            />
          </section>
          <section className="grid gap-4 xl:grid-cols-[0.9fr_1.35fr_1.2fr]">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-xs font-extrabold">
                Authorization Status (This Month)
              </h2>
              <div className="mt-7">
                <Donut />
              </div>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
                <h2 className="text-xs font-extrabold">
                  Recent Approved Requests
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveNav("Approved Requests")}
                  className="text-[10px] font-bold text-blue-600"
                >
                  View All →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[530px] text-left text-[9px]">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      {[
                        "Request ID",
                        "Requested By",
                        "Item",
                        "Qty",
                        "Approved Date",
                        "Status",
                      ].map((heading) => (
                        <th key={heading} className="px-2 py-2 font-semibold">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {approvedRequests.map((row) => (
                      <tr
                        key={row[0]}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-2 py-2 font-semibold">{row[0]}</td>
                        <td className="px-2 py-2">{row[1]}</td>
                        <td className="px-2 py-2">{row[2]}</td>
                        <td className="px-2 py-2">{row[3]}</td>
                        <td className="px-2 py-2">{row[4]}</td>
                        <td className="px-2 py-2">
                          <Status value={row[5]} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-xs font-extrabold">
                Requests Trend (This Month)
              </h2>
              <div className="mt-3">
                <Trend />
              </div>
            </div>
          </section>
          <section className="grid gap-4 xl:grid-cols-[0.9fr_1.35fr_1.2fr]">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-xs font-extrabold">Inventory Summary</h2>
              <div className="mt-4 divide-y divide-slate-100 text-[10px]">
                {[
                  ["Total Items", "1,256", Package],
                  ["Total Quantity (All Items)", "15,430", Warehouse],
                  ["Items in Stock", "1,233", CheckCircle2],
                  ["Low Stock Items", "23", ShieldAlert],
                  ["Out of Stock Items", "4", X],
                ].map(([label, value, Icon]) => (
                  <div key={label} className="flex items-center gap-2 py-2">
                    <Icon className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="flex-1">{label}</span>
                    <strong
                      className={
                        label.includes("Low") || label.includes("Out")
                          ? "text-red-600"
                          : ""
                      }
                    >
                      {value}
                    </strong>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveNav("Inventory Overview")}
                className="mt-3 w-full rounded-lg bg-[#079447] py-2 text-[10px] font-bold text-white"
              >
                View Inventory Overview →
              </button>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
                <h2 className="text-xs font-extrabold">
                  Assignments to Storekeeper
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveNav("Assign to Storekeeper")}
                  className="text-[10px] font-bold text-blue-600"
                >
                  View All →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[530px] text-left text-[9px]">
                  <thead className="bg-slate-50">
                    <tr>
                      {[
                        "Assignment ID",
                        "Request ID",
                        "Storekeeper",
                        "Assigned Date",
                        "Status",
                      ].map((heading) => (
                        <th key={heading} className="px-2 py-2 font-semibold">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {assignments.map((row) => (
                      <tr
                        key={row[0]}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-2 py-2 font-semibold">{row[0]}</td>
                        <td className="px-2 py-2">{row[1]}</td>
                        <td className="px-2 py-2">{row[2]}</td>
                        <td className="px-2 py-2">{row[3]}</td>
                        <td className="px-2 py-2">
                          <Status value={row[4]} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-xs font-extrabold">Quick Actions</h2>
              <div className="mt-4 space-y-2">
                {[
                  [
                    "Authorize Requests",
                    ShieldAlert,
                    "text-emerald-700 bg-emerald-50",
                  ],
                  ["Assign to Storekeeper", Users, "text-blue-700 bg-blue-50"],
                  [
                    "Inventory Report",
                    FileSpreadsheet,
                    "text-purple-700 bg-purple-50",
                  ],
                  [
                    "Low Stock Report",
                    ShieldAlert,
                    "text-orange-700 bg-orange-50",
                  ],
                ].map(([label, Icon, tone]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setActiveNav(label === "Inventory Report" || label === "Low Stock Report" ? "Inventory Overview" : label)}
                    className={`flex w-full items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 text-left text-[10px] font-bold ${tone}`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="flex-1">{label}</span>
                    <span>›</span>
                  </button>
                ))}
              </div>
            </div>
          </section>
          <footer className="property-admin-footer">
            © 2025 BDU Smart Store Management System · Property Administrator Portal
          </footer>
        </div>
      </main>
    </div>
  );
}
