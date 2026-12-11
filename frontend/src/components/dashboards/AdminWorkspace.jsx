/* eslint-disable no-unused-vars */
import React from "react";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  Bell,
  Boxes,
  CalendarDays,
  ChartNoAxesColumn,
  CheckCircle,
  Clock3,
  ChevronDown,
  Database,
  FileText,
  FileWarning,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  Server,
  Settings,
  Shield,
  TriangleAlert,
  Users,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import api from "../../services/api";
import bduLogo from "../../assets/logo.png";
import UserManagementView from "../admin/AdminUserManagementView";
import RolesPermissionsView from "../admin/RolesPermissionsView";
import ItemsManagementView from "../admin/ItemsManagementView";
import CategoriesManagementView from "../admin/CategoriesManagementView";
import SystemSettingsView from "../admin/SystemSettingsView";
import AuditLogsView from "../admin/AuditLogsView";
import ReportsView from "../admin/ReportsView";
import BackupRestoreView from "../admin/BackupRestoreView";
import NotificationsView from "../admin/NotificationsView";
import SystemActivityView from "../admin/SystemActivityView";
import AccountRequestsView from "../admin/AccountRequestsView";
import SmartCopilotPanel from "../SmartCopilotPanel";
import ClerkProfileAvatar from "./ClerkProfileAvatar";
import AdminProfileView from "../admin/AdminProfileView";
import MaterialLossReportsPage from "../../pages/MaterialLossReportsPage";

const ADMIN_PROFILE_PHOTO_KEY = "adminProfilePhoto";
const ADMIN_PHOTO_UPDATED_EVENT = "bdu:admin-photo-updated";

const navItems = [
  ["Dashboard", LayoutDashboard],
  ["User Management", Users],
  ["Account Requests", Users],
  ["Roles & Permissions", Shield],
  ["System Settings", Settings],
  ["Audit Logs", FileText],
  ["Reports", ChartNoAxesColumn],
  ["Loss Reports", FileWarning],
  ["Backup & Restore", HardDrive],
  ["Notifications", Bell],
  ["System Activity", Activity],
  ["Profile", Users],
];
const logs = [
  ["May 11, 2025 10:30 AM", "admin", "Login", "Admin logged in successfully"],
  ["May 11, 2025 10:22 AM", "admin", "Create User", 'New user "Selam Tesfaye" created'],
  ["May 11, 2025 09:58 AM", "admin", "Update Item", 'Updated item "A4 Paper" details'],
  ["May 11, 2025 09:45 AM", "admin", "Backup", "Database backup completed"],
  ["May 11, 2025 09:30 AM", "admin", "Update Role", "Updated role permissions"],
];
const stock = [
  ["A4 Paper (ream)", "5", "10", "Low"],
  ["Blue Pen (pcs)", "12", "20", "Low"],
  ["Toner Cartridge", "2", "5", "Low"],
  ["Stapler Pin (box)", "8", "15", "Low"],
  ["File Folder (pcs)", "7", "15", "Low"],
];
function Status({ value }) {
  const tone =
    value === "Approved"
      ? "bg-emerald-100 text-emerald-700"
      : value === "Pending"
        ? "bg-amber-100 text-amber-700"
        : "bg-red-100 text-red-700";
  return (
    <span className={`rounded px-2 py-1 text-[10px] font-bold ${tone}`}>
      {value}
    </span>
  );
}
function Donut({ roles = [] }) {
  const colors = ["bg-blue-600", "bg-emerald-600", "bg-amber-500", "bg-violet-600", "bg-cyan-500", "bg-orange-500"];
  const total = roles.reduce((sum, item) => sum + item.count, 0) || 1;
  const stops = roles.reduce((result, item, index) => {
    const start = result.end;
    const end = start + (item.count / total) * 100;
    result.parts.push(`${["#2563eb", "#2f9e52", "#f59e0b", "#6d35d4", "#36b6d1", "#f97316"][index % 6]} ${start}% ${end}%`);
    result.end = end;
    return result;
  }, { parts: [], end: 0 });
  return (
    <div className="flex items-center gap-8">
      <div
        className="relative h-40 w-40 shrink-0 rounded-full shadow-inner"
        style={{
          background: `conic-gradient(${stops.parts.join(", ") || "#cbd5e1 0 100%"})`,
        }}
      >
        <div className="absolute inset-10 rounded-full bg-white" />
      </div>
      <div className="space-y-3 text-xs text-slate-700">
        {roles.map((item, index) => (
          <p key={item.role}><span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${colors[index % colors.length]}`} />{item.role} <strong>{item.count}</strong> ({Math.round((item.count / total) * 100)}%)</p>
        ))}
      </div>
    </div>
  );
}
function Trend({ trend = [] }) {
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      label: date.toLocaleString("en-US", { month: "short" }),
    };
  });
  const values = months.map(({ year, month }) => (
    trend.find((entry) => Number(entry._id?.year) === year && Number(entry._id?.month) === month)?.count || 0
  ));
  const maximum = Math.max(...values, 1);
  const points = values.map((value, index) => `${12 + index * 58},${125 - (value / maximum) * 97}`).join(" ");
  return (
    <div>
      <svg role="img" aria-label="Monthly material requests over the last six months" viewBox="0 0 320 140" className="h-44 w-full">
        {[20, 55, 90, 125].map((y) => (
          <line key={y} x1="0" x2="320" y1={y} y2={y} stroke="#e2e8f0" />
        ))}
        <polyline
          points={points}
          fill="none"
          stroke="#2563eb"
          strokeWidth="3"
        />
        {points.split(" ").map((point) => {
          const [x, y] = point.split(",");
          return <circle key={point} cx={x} cy={y} r="4" fill="#2563eb" />;
        })}
      </svg>
      <div className="flex justify-around text-xs font-medium text-slate-500">
        {months.map(({ label, year, month }) => <span key={`${year}-${month}`}>{label}</span>)}
      </div>
    </div>
  );
}
class AdminViewErrorBoundary extends React.Component {
  state = { hasError: false, errorMessage: "" };

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || "Unknown rendering error" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[320px] bg-slate-50 p-6 lg:p-10">
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800 shadow-sm">
            <h2 className="text-lg font-bold">User Management could not be displayed.</h2>
            <p className="mt-2 text-sm">Reload this section to continue working.</p>
            {this.state.errorMessage && <p className="mt-2 rounded-lg bg-red-100 px-3 py-2 font-mono text-xs">{this.state.errorMessage}</p>}
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: "" })}
              className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-800"
            >
              Reload User Management
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
function AdminOverview({ onNavigate, dashboard, loading, error }) {
  const totals = dashboard?.totals || {};
  const transactionActivity = (dashboard?.recentTransactions || []).map((transaction) => [
    new Date(transaction.transactionDate || transaction.createdAt).toLocaleString(),
    transaction.performedBy?.name || "System",
    `${transaction.transactionType || "stock"} transaction`,
    `${transaction.item?.name || "Inventory item"} · ${transaction.quantity || 0} units`,
  ]);
  const requestActivity = (dashboard?.recentRequests || []).map((request) => [
    new Date(request.requestDate || request.createdAt).toLocaleString(),
    request.requester?.name || "Requester",
    "Material request",
    `${request.requestCode || "Request"} · ${request.status || "pending"}`,
  ]);
  const recentActivity = [...transactionActivity, ...requestActivity].slice(0, 8);
  const lowStock = dashboard?.lowStockItems || [];
  return (
    <div className="space-y-6 bg-[linear-gradient(135deg,#f7fbff_0%,#eef7ff_55%,#f7faf9_100%)] p-6 lg:p-10">
      <section className="relative overflow-hidden rounded-3xl bg-[#062b58] p-7 text-white shadow-[0_18px_50px_rgba(6,43,88,0.18)] lg:p-9">
        <div className="absolute right-0 top-0 h-full w-2/5 bg-[radial-gradient(circle_at_center,rgba(45,212,191,0.28),transparent_68%)]" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">Operations command center</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight lg:text-4xl">See what needs attention now.</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100 lg:text-base">Live inventory, requests, users, and workflow signals brought together for faster decisions.</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur-sm">
            <p className="text-xs font-semibold text-cyan-200">Live data status</p>
            <p className="mt-1 flex items-center gap-2 text-lg font-extrabold"><span className={`h-2.5 w-2.5 rounded-full ${error ? "bg-red-400" : "bg-emerald-400"}`} />{error ? "Needs attention" : loading ? "Syncing" : "Live and connected"}</p>
            {dashboard?.generatedAt && <p className="mt-1 text-xs text-blue-100">Updated {new Date(dashboard.generatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>}
          </div>
        </div>
      </section>
      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700">Live dashboard unavailable: {error}</div>}
      {loading && <div className="rounded-xl border border-blue-100 bg-blue-50 px-5 py-4 text-sm font-semibold text-blue-700">Syncing live operational data from MongoDB...</div>}
      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Total Users", totals.users ?? "—", Users, "text-blue-600", "bg-blue-50"],
          ["Inventory SKUs", totals.items ?? "—", Package, "text-emerald-600", "bg-emerald-50"],
          ["Active Requests", totals.requests ?? "—", FileText, "text-violet-600", "bg-violet-50"],
          ["Low Stock Items", totals.lowStock ?? "—", TriangleAlert, "text-amber-600", "bg-amber-50"],
        ].map(([label, value, Icon, tone, iconBg]) => (
          <div key={label} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.06)] transition-transform hover:-translate-y-1">
            <div className="flex justify-between">
              <div>
                <p className={`text-sm font-bold ${tone}`}>{label}</p>
                <b className="mt-3 block text-4xl tracking-tight text-slate-950">{value}</b>
                <small className="mt-2 block text-xs text-slate-500">Live from the operational database</small>
              </div>
              <span className={`h-14 w-14 rounded-2xl p-3.5 ${iconBg}`}><Icon className={`h-7 w-7 ${tone}`} /></span>
            </div>
          </div>
        ))}
      </section>
      <section className="grid gap-5 xl:grid-cols-[0.9fr_1.2fr_1fr]">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
          <h2 className="text-base font-extrabold text-slate-900">Users by role</h2>
          <div className="mt-7">
            <Donut roles={dashboard?.roleBreakdown || []} />
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
          <h2 className="text-base font-extrabold text-slate-900">
            Request Trend (Last 6 Months)
          </h2>
          <div className="mt-4">
            <Trend trend={dashboard?.requestTrend || []} />
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
          <div className="flex justify-between">
            <h2 className="text-base font-extrabold text-slate-900">
              System Activity (Latest Logs)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("System Activity")}
              className="text-[10px] font-bold text-blue-600"
            >
              View All
            </button>
          </div>
          <table className="mt-5 w-full text-left text-xs">
            <thead>
              <tr>
                {["Time", "User", "Action", "Details"].map((heading) => (
                  <th key={heading} className="px-2 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentActivity.length ? recentActivity.map((row) => (
                <tr key={row[0]} className="border-b">
                  <td className="px-2 py-3 text-slate-500">{row[0]}</td>
                  <td className="px-2 py-3 font-semibold">{row[1]}</td>
                  <td className="px-2 py-3">{row[2]}</td>
                  <td className="px-2 py-3">{row[3]}</td>
                </tr>
              )) : <tr><td colSpan="4" className="px-1 py-6 text-center text-slate-500">No recent stock activity.</td></tr>}
            </tbody>
          </table>
          <button
            type="button"
            onClick={() => onNavigate("System Activity")}
            className="mt-4 w-full rounded-xl bg-blue-50 py-3 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
          >
            View All Logs
          </button>
        </div>
      </section>
      <section className="grid gap-5 xl:grid-cols-[1.25fr_0.9fr]">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Live operational signals</p>
          <h2 className="mt-2 text-lg font-extrabold text-slate-900">Attention queue</h2>
          <p className="mt-1 text-sm text-slate-500">Priorities calculated from the latest dashboard data.</p>
          <div className="mt-5 space-y-3">
            {totals.pendingApproval > 0 && (
              <button type="button" onClick={() => onNavigate("Reports")} className="flex w-full items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left transition hover:bg-amber-100">
                <span>
                  <b className="block text-sm text-amber-950">Approval review needed</b>
                  <span className="mt-1 block text-xs text-amber-800">{totals.pendingApproval} request{totals.pendingApproval === 1 ? "" : "s"} awaiting review</span>
                </span>
                <FileText className="h-5 w-5 shrink-0 text-amber-700" />
              </button>
            )}
            {totals.lowStock > 0 && (
              <button type="button" onClick={() => onNavigate("Reports")} className="flex w-full items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-left transition hover:bg-rose-100">
                <span>
                  <b className="block text-sm text-rose-950">Reorder level reached</b>
                  <span className="mt-1 block text-xs text-rose-800">{totals.lowStock} inventory item{totals.lowStock === 1 ? "" : "s"} at or below minimum stock</span>
                </span>
                <TriangleAlert className="h-5 w-5 shrink-0 text-rose-700" />
              </button>
            )}
            {!totals.pendingApproval && !totals.lowStock && !loading && !error && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">No critical approval or stock alerts in the latest snapshot.</div>
            )}
            {loading && <div className="rounded-xl bg-slate-100 p-4 text-sm text-slate-500">Loading current attention signals...</div>}
            {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Attention signals could not be refreshed.</div>}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Inventory watch</p>
              <h2 className="mt-2 text-lg font-extrabold text-slate-900">Lowest stock items</h2>
            </div>
            <button type="button" onClick={() => onNavigate("Reports")} className="text-xs font-bold text-blue-700 hover:text-blue-900">View report</button>
          </div>
          <div className="mt-4 space-y-2">
            {lowStock.length ? lowStock.slice(0, 4).map((row) => (
              <div key={row._id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-3 last:border-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">{row.item?.name || "Unnamed item"}</p>
                  <p className="mt-1 text-xs text-slate-500">Minimum level {row.reorderLevel}</p>
                </div>
                <span className="shrink-0 rounded-md bg-rose-50 px-2.5 py-1.5 text-xs font-extrabold text-rose-700">{row.quantityOnHand} remaining</span>
              </div>
            )) : <p className="py-8 text-center text-sm text-slate-500">No items are at or below reorder level.</p>}
          </div>
        </div>
      </section>
      <SmartCopilotPanel currentUser={{ role: "Admin" }} telemetryMetrics={{ lowStockCount: totals.lowStock, pendingApproval: totals.pendingApproval }} realtimeEventCount={recentActivity.length} onAction={() => onNavigate("System Activity")} />
    </div>
  );
}

export default function AdminWorkspace() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [dashboard, setDashboard] = useState(null);
  const [dashboardError, setDashboardError] = useState("");
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const displayName = user?.name || "System Administrator";
  const attentionCount = (dashboard?.totals?.lowStock || 0) + (dashboard?.totals?.pendingApproval || 0);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setDashboardLoading(true);
      try {
        const response = await api.get("/dashboard/stats");
        if (active) {
          setDashboard(response.data.data);
          setDashboardError("");
        }
      } catch (error) {
        if (active) setDashboardError(error.response?.data?.message || "Check that the API and MongoDB are running.");
      } finally {
        if (active) setDashboardLoading(false);
      }
    };
    loadDashboard();
    return () => { active = false; };
  }, [refreshKey]);
  const handleLogout = () => {
    logout();
    navigate("/login");
  };
  return (
    <div className="ux-shell flex h-screen overflow-hidden text-slate-800">
      <aside className={`ux-sidebar admin-sidebar fixed inset-y-0 left-0 z-40 w-72 shrink-0 flex-col text-white ${sidebarOpen ? "flex" : "hidden"} md:sticky md:top-0 md:flex md:h-screen`}>
        <div className="border-b border-white/10 px-4 py-5">
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-3 shadow-inner">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white p-1.5 shadow-lg shadow-slate-950/20">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-[10px] font-black tracking-[0.2em] uppercase text-emerald-200">BDU</p>
            <b className="text-sm">Smart Store</b>
            <p className="text-xs text-emerald-100/80">Management System</p>
          </div>
          </div>
          <div className="mt-4 flex items-center justify-between px-1">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-300">System admin</span>
            <span className="flex items-center gap-1.5 rounded-full border border-blue-300/25 bg-blue-400/10 px-2 py-1 text-[9px] font-bold text-blue-200">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-300" />
              Secure
            </span>
          </div>
        </div>
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-6">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => { setActiveNav(label); setSidebarOpen(false); }}
              className={`group relative flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${activeNav === label ? "bg-[#2563eb] text-white shadow-[0_8px_20px_rgba(37,99,235,0.28),inset_0_0_0_1px_rgba(191,219,254,0.4)]" : "text-emerald-50/85 hover:bg-white/10 hover:text-white"}`}
            >
              {activeNav === label && <span className="absolute left-0 h-6 w-1 rounded-r-full bg-blue-200" aria-hidden="true" />}
              <Icon className={`h-4 w-4 ${activeNav === label ? "text-blue-100" : "text-emerald-200/80 group-hover:text-white"}`} />
              {label}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={handleLogout}
          className="mx-4 mb-5 flex items-center gap-3 rounded-xl border-t border-white/10 px-3 pt-5 text-sm font-semibold text-white hover:text-blue-200"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </aside>
      <motion.main initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
        <header className="ux-topbar flex min-h-[88px] shrink-0 items-center justify-between px-6 lg:px-10">
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => setSidebarOpen((value) => !value)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden" aria-label="Toggle admin navigation">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className="ux-breadcrumb"><span>Dashboard</span><span>›</span><span className="current">{activeNav}</span></div>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">Admin Dashboard</h1>
              <p className="mt-1 text-sm text-slate-500">
                Welcome back, {displayName}!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setRefreshKey((value) => value + 1)}
              className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 lg:flex"
              disabled={dashboardLoading}
            >
              <RefreshCw className={`h-4 w-4 ${dashboardLoading ? "animate-spin" : ""}`} />
              Refresh live data
            </button>
            <div className="hidden items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-2 text-slate-600 lg:flex">
              <CalendarDays className="h-4 w-4" />
              <b className="text-sm">{new Date().toLocaleDateString()}</b>
            </div>
              <button
              type="button"
              onClick={() => { setNotificationsOpen((value) => !value); setActiveNav("Notifications"); }}
                className="relative rounded-xl p-2.5 transition hover:bg-slate-100"
                aria-label={`Open notifications${attentionCount ? `, ${attentionCount} requiring attention` : ""}`}
            >
              <Bell className="h-5 w-5 text-slate-700" />
              {attentionCount > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-bold text-white">{attentionCount}</span>}
            </button>
            <div className="relative border-l border-slate-200 pl-4">
              <button
                type="button"
                onClick={() => setProfileOpen((value) => !value)}
                className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-slate-100"
              >
                <ClerkProfileAvatar displayName={displayName} profileLabel="Administrator" storageKey={ADMIN_PROFILE_PHOTO_KEY} updatedEvent={ADMIN_PHOTO_UPDATED_EVENT} className="h-9 w-9 border-emerald-200 bg-emerald-50 text-emerald-800" />
                <span className="hidden text-[10px] sm:block">
                  <b className="text-sm">{displayName}</b>
                  <small className="mt-0.5 block text-xs text-slate-500">
                    System Administrator
                  </small>
                </span>
                <ChevronDown className="h-3 w-3" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-12 z-10 flex w-44 flex-col gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new Event("bdu:open-password-change"))}
                    className="rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                  >
                    Change password
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-lg px-3 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {activeNav === "Dashboard" ? (
            <AdminOverview onNavigate={setActiveNav} dashboard={dashboard} loading={dashboardLoading} error={dashboardError} />
          ) : activeNav === "User Management" ? (
            <AdminViewErrorBoundary>
              <UserManagementView />
            </AdminViewErrorBoundary>
          ) : activeNav === "Account Requests" ? (
            <AccountRequestsView onNavigate={setActiveNav} />
          ) : activeNav === "Roles & Permissions" ? (
            <RolesPermissionsView />
          ) : activeNav === "Items Management" ? (
            <ItemsManagementView />
          ) : activeNav === "Categories" ? (
            <CategoriesManagementView />
          ) : activeNav === "System Settings" ? (
            <SystemSettingsView />
          ) : activeNav === "Audit Logs" ? (
            <AuditLogsView />
          ) : activeNav === "Reports" ? (
            <ReportsView />
          ) : activeNav === "Loss Reports" ? (
            <MaterialLossReportsPage embedded />
          ) : activeNav === "Backup & Restore" ? (
            <BackupRestoreView />
          ) : activeNav === "Notifications" ? (
            <NotificationsView />
          ) : activeNav === "System Activity" ? (
            <SystemActivityView />
          ) : activeNav === "Profile" ? (
            <div className="relative">
              <AdminProfileView />
              <div className="pointer-events-none absolute right-5 top-5 z-10 flex gap-2 lg:right-8 lg:top-8">
                <button type="button" onClick={() => window.dispatchEvent(new Event("bdu:open-photo:adminProfilePhoto"))} className="pointer-events-auto rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700">Edit photo</button>
                <button type="button" onClick={() => window.dispatchEvent(new Event("bdu:open-password-change"))} className="pointer-events-auto rounded-lg bg-[#1689c7] px-3 py-2 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#0f6f9f]">Change password</button>
              </div>
            </div>
          ) : (
            <div className="p-7 text-sm font-bold text-slate-700">
              {activeNav}
            </div>
          )}
        </div>
        <footer className="shrink-0 border-t border-slate-200 bg-white px-6 py-2.5 text-[11px] text-slate-500 lg:px-10">
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-slate-700">BDU Smart Store</span>
            <span>System Administration · {new Date().getFullYear()}</span>
          </div>
        </footer>
      </motion.main>
    </div>
  );
}
