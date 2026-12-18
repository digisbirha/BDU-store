/* eslint-disable no-unused-vars */
import React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Bell,
  Boxes,
  ChartNoAxesColumn,
  CheckCircle,
  ClipboardList,
  Clock3,
  ChevronDown,
  Database,
  FileText,
  FileWarning,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  RefreshCw,
  Search,
  Server,
  Settings,
  Shield,
  TriangleAlert,
  Tag,
  Users,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import api from "../../services/api";
import authService from "../../services/authService";
import bduLogo from "../../assets/logo.png";
import adminCampus from "../../assets/image2.png";
import UserManagementView from "../admin/AdminUserManagementView";
import RolesPermissionsView from "../admin/RolesPermissionsView";
import ItemsManagementView from "../admin/ItemsManagementView";
import CategoriesManagementView from "../admin/CategoriesManagementView";
import SystemSettingsView from "../admin/SystemSettingsView";
import AuditLogsView from "../admin/AuditLogsLiveView";
import ReportsView from "../admin/ReportsView";
import BackupRestoreView from "../admin/BackupRestoreView";
import NotificationsView from "../admin/NotificationsView";
import SystemActivityView from "../admin/SystemActivityView";
import AccountRequestsView from "../admin/AccountRequestsView";
import SmartCopilotPanel from "../SmartCopilotPanel";
import ClerkProfileAvatar from "./ClerkProfileAvatar";
import AdminProfileView from "../admin/AdminProfileView";
import MaterialLossReportsPage from "../../pages/MaterialLossReportsPage";
import NewsletterManagementView from "../admin/NewsletterManagementView";
import MaterialRequestTracking from "../requests/MaterialRequestTracking";
import LanguageSwitcher from "../LanguageSwitcher";
import { openSmartChatWorkspace } from "../../utils/smartChat";

const ADMIN_PROFILE_PHOTO_KEY = "adminProfilePhoto";
const ADMIN_PHOTO_UPDATED_EVENT = "bdu:admin-photo-updated";

const navItems = [
  ["Dashboard", LayoutDashboard],
  ["User Management", Users],
  ["Account Requests", Users],
  ["Items Management", Package],
  ["Categories", Tag],
  ["Roles & Permissions", Shield],
  ["Audit Logs", FileText],
  ["Request Tracking", ClipboardList],
  ["Reports", ChartNoAxesColumn],
  ["Loss Reports", FileWarning],
  ["Backup & Restore", HardDrive],
  ["Newsletter", Mail],
];
function Donut({ roles = [] }) {
  const colors = ["bg-blue-600", "bg-emerald-600", "bg-amber-500", "bg-violet-600", "bg-cyan-500", "bg-orange-500"];
  if (!roles.length) {
    return <p className="py-12 text-center text-sm text-slate-500">No user-role data is available yet.</p>;
  }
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
  if (!trend.some((entry) => Number(entry.count) > 0)) {
    return <p className="py-12 text-center text-sm text-slate-500">No material-request activity was recorded in the last six months.</p>;
  }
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
  const [activityType, setActivityType] = useState("all");
  const totals = dashboard?.totals || {};
  const smartBrief = dashboard?.smartBrief || [];
  const recommendedDestination = totals.pendingApproval > 0
    ? "Request Tracking"
    : totals.lowStock > 0
      ? "Items Management"
      : "System Activity";
  const transactionActivity = (dashboard?.recentTransactions || []).map((transaction, index) => {
    const happenedAt = new Date(transaction.transactionDate || transaction.createdAt);
    const occurredAt = happenedAt.getTime();
    return {
      id: `transaction-${transaction._id || index}`,
      occurredAt: Number.isFinite(occurredAt) ? occurredAt : 0,
      time: Number.isFinite(occurredAt) ? happenedAt.toLocaleString() : "Time unavailable",
      user: transaction.performedBy?.name || "System",
      action: `${transaction.transactionType || "Stock"} transaction`,
      details: `${transaction.item?.name || "Inventory item"} · ${transaction.quantity || 0} units`,
      type: "inventory",
    };
  });
  const requestActivity = (dashboard?.recentRequests || []).map((request, index) => {
    const happenedAt = new Date(request.requestDate || request.createdAt);
    const occurredAt = happenedAt.getTime();
    return {
      id: `request-${request._id || index}`,
      occurredAt: Number.isFinite(occurredAt) ? occurredAt : 0,
      time: Number.isFinite(occurredAt) ? happenedAt.toLocaleString() : "Time unavailable",
      user: request.requester?.name || "Requester",
      action: "Material request",
      details: `${request.requestCode || "Request"} · ${request.status || "Pending"}`,
      type: "request",
    };
  });
  const recentActivity = [...transactionActivity, ...requestActivity]
    .sort((left, right) => right.occurredAt - left.occurredAt)
    .slice(0, 8);
  const visibleActivity = activityType === "all"
    ? recentActivity
    : recentActivity.filter((activity) => activity.type === activityType);
  const lowStock = dashboard?.lowStockItems || [];
  return (
    <div className="space-y-6 bg-[linear-gradient(135deg,#f7fbff_0%,#eef7ff_55%,#f7faf9_100%)] p-6 lg:p-10">
      <section className="relative isolate overflow-hidden rounded-3xl bg-[#062b58] text-white shadow-[0_18px_50px_rgba(6,43,88,0.18)]">
        <img src={adminCampus} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_45%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#052653]/95 via-[#073875]/80 to-[#073875]/25" />
        <div className="relative flex min-h-48 flex-col gap-6 px-6 py-6 md:flex-row md:items-center md:justify-between lg:px-9">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-blue-950/30 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Operations command center
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight lg:text-4xl">See what needs attention now.</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100 lg:text-base">Live inventory, requests, users, and workflow signals brought together for faster decisions.</p>
            <button
              type="button"
              onClick={() => onNavigate(recommendedDestination)}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-yellow-400 px-5 py-2.5 text-xs font-extrabold text-blue-950 shadow-sm transition hover:bg-yellow-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-300"
            >
              View details
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="min-w-[220px] rounded-2xl border border-cyan-200/30 bg-blue-950/45 px-5 py-4 shadow-lg backdrop-blur-md">
            <p className="flex items-center gap-2 text-xs font-semibold text-cyan-100"><span className={`h-2.5 w-2.5 rounded-full ${error ? "bg-red-400" : loading ? "animate-pulse bg-amber-300" : "animate-pulse bg-emerald-400"}`} />Live data status</p>
            <p className="mt-2 text-lg font-extrabold">{error ? "Connection needs attention" : loading ? "Syncing live data" : "Live and connected"}</p>
            <p className="mt-1 text-[10px] text-blue-100">
              {dashboard?.generatedAt
                ? `Updated ${new Date(dashboard.generatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · auto-refreshes every minute`
                : loading ? "Connecting to live system data..." : "Live data is unavailable"}
            </p>
          </div>
        </div>
      </section>
      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700">Live dashboard unavailable: {error}</div>}
      {loading && <div className="rounded-xl border border-blue-100 bg-blue-50 px-5 py-4 text-sm font-semibold text-blue-700">Syncing live operational data from MongoDB...</div>}
      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Total Users", totals.users ?? "—", Users, "text-blue-600", "bg-blue-50", "User Management"],
          ["Inventory SKUs", totals.items ?? "—", Package, "text-emerald-600", "bg-emerald-50", "Items Management"],
          ["Active Requests", totals.requests ?? "—", FileText, "text-violet-600", "bg-violet-50", "Request Tracking"],
          ["Low Stock Items", totals.lowStock ?? "—", TriangleAlert, "text-amber-600", "bg-amber-50", "Items Management"],
        ].map(([label, value, Icon, tone, iconBg, destination]) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigate(destination)}
            aria-label={`${label}: ${value}. Open ${destination}.`}
            className="rounded-2xl border border-slate-200/80 bg-white p-6 text-left shadow-[0_10px_30px_rgba(15,23,42,0.06)] transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <div className="flex justify-between">
              <div>
                <p className={`text-sm font-bold ${tone}`}>{label}</p>
                <b className="mt-3 block text-4xl tracking-tight text-slate-950">{value}</b>
                <small className="mt-2 block text-xs text-slate-500">Live · Open {destination}</small>
              </div>
              <span className={`h-14 w-14 rounded-2xl p-3.5 ${iconBg}`}><Icon className={`h-7 w-7 ${tone}`} /></span>
            </div>
          </button>
        ))}
      </section>
      <section aria-label="Admin quick actions" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Manage users",
            description: "Review accounts and access",
            destination: "User Management",
            Icon: Users,
          },
          {
            label: "Review requests",
            description: totals.pendingApproval
              ? `${totals.pendingApproval} request${totals.pendingApproval === 1 ? "" : "s"} awaiting review`
              : "Open the material request queue",
            destination: "Request Tracking",
            Icon: ClipboardList,
            count: totals.pendingApproval,
          },
          {
            label: "Check stock alerts",
            description: totals.lowStock
              ? `${totals.lowStock} item${totals.lowStock === 1 ? "" : "s"} at reorder level`
              : "Review inventory and reorder levels",
            destination: "Items Management",
            Icon: TriangleAlert,
            count: totals.lowStock,
          },
          {
            label: "View reports",
            description: "Explore operational trends",
            destination: "Reports",
            Icon: ChartNoAxesColumn,
          },
        ].map(({ label, description, destination, Icon, count }) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigate(destination)}
            className="group flex min-h-20 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-100">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-sm font-bold text-slate-900">
                {label}
                {count > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">{count}</span>}
              </span>
              <span className="mt-1 block text-xs text-slate-500">{description}</span>
            </span>
          </button>
        ))}
      </section>
      <section className="flex flex-col gap-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <Activity className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-extrabold text-slate-900">Smart operational brief</p>
            <div className="mt-1 space-y-1 text-xs leading-5 text-slate-600">
              {smartBrief.length > 0
                ? smartBrief.map((insight) => <p key={insight}>{insight}</p>)
                : <p>{loading ? "Preparing insights from current system data..." : error ? "Operational insights are unavailable until live data reconnects." : "No operational insights are available yet."}</p>}
            </div>
          </div>
        </div>
        {!loading && !error && (
          <button
            type="button"
            onClick={() => onNavigate(recommendedDestination)}
            className="shrink-0 rounded-xl bg-[#0b3156] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#164a78] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Review priority
          </button>
        )}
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Recent activity</h2>
              <p className="mt-1 text-[10px] text-slate-500">Latest requests and inventory transactions</p>
            </div>
            <div className="flex items-center gap-2">
              <label className="sr-only" htmlFor="admin-activity-filter">Filter recent activity</label>
              <select
                id="admin-activity-filter"
                value={activityType}
                onChange={(event) => setActivityType(event.target.value)}
                className="max-w-32 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-semibold text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="all">All activity</option>
                <option value="request">Requests</option>
                <option value="inventory">Inventory</option>
              </select>
              <button
                type="button"
                onClick={() => onNavigate("System Activity")}
                className="whitespace-nowrap text-[10px] font-bold text-blue-600 hover:text-blue-800"
              >
                View all
              </button>
            </div>
          </div>
          <div className="mt-4 overflow-x-auto">
          <table className="min-w-[420px] w-full text-left text-xs">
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
              {visibleActivity.length ? visibleActivity.map((row) => (
                <tr key={row.id} className="border-b">
                  <td className="whitespace-nowrap px-2 py-3 text-slate-500">{row.time}</td>
                  <td className="px-2 py-3 font-semibold">{row.user}</td>
                  <td className="px-2 py-3">{row.action}</td>
                  <td className="px-2 py-3">{row.details}</td>
                </tr>
              )) : <tr><td colSpan="4" className="px-1 py-6 text-center text-slate-500">No activity matches this filter.</td></tr>}
            </tbody>
          </table>
          </div>
        </div>
      </section>
      <section className="grid gap-5 xl:grid-cols-[1.25fr_0.9fr]">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Live operational signals</p>
          <h2 className="mt-2 text-lg font-extrabold text-slate-900">Attention queue</h2>
          <p className="mt-1 text-sm text-slate-500">Priorities calculated from the latest dashboard data.</p>
          <div className="mt-5 space-y-3">
            {totals.pendingApproval > 0 && (
              <button type="button" onClick={() => onNavigate("Request Tracking")} className="flex w-full items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left transition hover:bg-amber-100">
                <span>
                  <b className="block text-sm text-amber-950">Approval review needed</b>
                  <span className="mt-1 block text-xs text-amber-800">{totals.pendingApproval} request{totals.pendingApproval === 1 ? "" : "s"} awaiting review</span>
                </span>
                <FileText className="h-5 w-5 shrink-0 text-amber-700" />
              </button>
            )}
            {totals.lowStock > 0 && (
              <button type="button" onClick={() => onNavigate("Items Management")} className="flex w-full items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-left transition hover:bg-rose-100">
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
            <button type="button" onClick={() => onNavigate("Items Management")} className="text-xs font-bold text-blue-700 hover:text-blue-900">View inventory</button>
          </div>
          <div className="mt-4 space-y-2">
            {lowStock.length ? lowStock.slice(0, 4).map((row) => (
              <button key={row._id} type="button" onClick={() => onNavigate("Items Management")} className="flex w-full items-center justify-between gap-3 border-b border-slate-100 py-3 text-left transition hover:bg-rose-50/60 last:border-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">{row.item?.name || "Unnamed item"}</p>
                  <p className="mt-1 text-xs text-slate-500">Minimum level {row.reorderLevel}</p>
                </div>
                <span className="shrink-0 rounded-md bg-rose-50 px-2.5 py-1.5 text-xs font-extrabold text-rose-700">{row.quantityOnHand} remaining</span>
              </button>
            )) : <p className="py-8 text-center text-sm text-slate-500">No items are at or below reorder level.</p>}
          </div>
        </div>
      </section>
      <SmartCopilotPanel currentUser={{ role: "Admin" }} telemetryMetrics={{ lowStockCount: totals.lowStock, pendingApproval: totals.pendingApproval }} realtimeEventCount={recentActivity.length} onAction={() => onNavigate("System Activity")} />
    </div>
  );
}

export default function AdminWorkspace() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [dashboard, setDashboard] = useState(null);
  const [dashboardError, setDashboardError] = useState("");
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [adminSearchQuery, setAdminSearchQuery] = useState("");
  const [adminSearchOpen, setAdminSearchOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const profileTriggerRef = useRef(null);
  const adminSearchRef = useRef(null);
  const [clockNow, setClockNow] = useState(() => new Date());
  const displayName = user?.name || "System Administrator";
  const unreadNotifications = dashboard?.totals?.unreadNotifications || 0;
  const adminSearchResults = useMemo(() => {
    const query = adminSearchQuery.trim().toLowerCase();
    if (!query) return [];

    const pageResults = [
      ...navItems.map(([label]) => label),
      "System Activity",
      "System Settings",
      "Notifications",
      "Profile",
    ]
      .filter((label) => label.toLowerCase().includes(query))
      .map((label) => ({ key: `page-${label}`, title: label, detail: "Open Admin workspace", destination: label }));
    const requestResults = (dashboard?.recentRequests || [])
      .filter((request) => [
        request.requestCode,
        request.requestId,
        request.requestTitle,
        request.purpose,
        request.status,
        request.department,
        request.requester?.name,
        request.printDocument?.documentNumber,
        request.printDocument?.fileName,
        request.printDocument?.originalName,
      ].filter(Boolean).join(" ").toLowerCase().includes(query))
      .map((request) => ({
        key: `request-${request._id}`,
        title: request.requestCode || request.requestId || "Material request",
        detail: `${request.requester?.name || "Requester"} · ${request.status || "Request"}`,
        destination: "Request Tracking",
      }));
    const transactionResults = (dashboard?.recentTransactions || [])
      .filter((transaction) => [
        transaction.transactionNumber,
        transaction.item?.name,
        transaction.item?.code,
        transaction.performedBy?.name,
      ].filter(Boolean).join(" ").toLowerCase().includes(query))
      .map((transaction) => ({
        key: `transaction-${transaction._id}`,
        title: transaction.transactionNumber || transaction.item?.name || "Inventory transaction",
        detail: `${transaction.item?.name || "Inventory item"} · ${transaction.quantity || 0} units`,
        destination: "Items Management",
      }));
    const inventoryResults = (dashboard?.lowStockItems || [])
      .filter((row) => [row.item?.name, row.item?.code].filter(Boolean).join(" ").toLowerCase().includes(query))
      .map((row) => ({
        key: `inventory-${row._id}`,
        title: row.item?.name || "Low stock item",
        detail: `${row.quantityOnHand ?? 0} remaining · reorder level ${row.reorderLevel ?? 0}`,
        destination: "Items Management",
      }));

    return [...pageResults, ...requestResults, ...transactionResults, ...inventoryResults].slice(0, 7);
  }, [adminSearchQuery, dashboard]);
  const saveAdminPhoto = async (profilePhoto) => {
    const updatedUser = await authService.updateProfilePhoto(user, profilePhoto);
    login(updatedUser);
  };

  useEffect(() => {
    const clockInterval = window.setInterval(() => setClockNow(new Date()), 1_000);
    return () => window.clearInterval(clockInterval);
  }, []);

  useEffect(() => {
    let active = true;
    let requestPending = false;
    const loadDashboard = async (showLoading = true) => {
      if (requestPending) return;
      requestPending = true;
      if (showLoading) setDashboardLoading(true);
      try {
        const response = await api.get("/dashboard/stats");
        const data = response.data?.data;
        if (!data || typeof data !== "object") throw new Error("The dashboard returned an empty response.");
        if (active) {
          setDashboard(data);
          setDashboardError("");
        }
      } catch (error) {
        if (active) setDashboardError(error.response?.data?.message || error.message || "Check that the API and MongoDB are running.");
      } finally {
        requestPending = false;
        if (active) setDashboardLoading(false);
      }
    };
    void loadDashboard();
    const refreshInterval = window.setInterval(() => { void loadDashboard(false); }, 60_000);
    return () => {
      active = false;
      window.clearInterval(refreshInterval);
    };
  }, [refreshKey]);

  useEffect(() => {
    if (!profileOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!profileMenuRef.current?.contains(event.target)) setProfileOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
        profileTriggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileOpen]);

  useEffect(() => {
    if (!adminSearchOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!adminSearchRef.current?.contains(event.target)) setAdminSearchOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setAdminSearchOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [adminSearchOpen]);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };
  const navigateToAdminSection = (section) => {
    if (section === "Smart Chat") {
      setSidebarOpen(false);
      setProfileOpen(false);
      setAdminSearchOpen(false);
      openSmartChatWorkspace();
      return;
    }
    setActiveNav(section);
    setSidebarOpen(false);
    setProfileOpen(false);
    setAdminSearchOpen(false);
    if (section === "Dashboard") setRefreshKey((value) => value + 1);
  };
  const selectAdminSearchResult = (destination) => {
    setAdminSearchQuery("");
    navigateToAdminSection(destination);
  };
  const toggleSidebar = () => {
    if (window.matchMedia("(min-width: 768px)").matches) {
      setSidebarCollapsed((collapsed) => !collapsed);
      return;
    }
    setSidebarOpen((open) => !open);
  };

  return (
    <div className="ux-shell flex h-screen overflow-hidden text-slate-800">
      <aside className={`ux-sidebar admin-sidebar fixed inset-y-0 left-0 z-40 w-72 shrink-0 flex-col text-white transition-[width] duration-200 ${sidebarOpen ? "flex" : "hidden"} md:sticky md:top-0 md:flex md:h-screen ${sidebarCollapsed ? "md:w-20" : "md:w-64 xl:w-72"}`}>
        <div className="border-b border-white/10 px-3 py-3">
          <div className={`flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5 shadow-inner ${sidebarCollapsed ? "md:justify-center md:px-2" : ""}`}>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-lg shadow-slate-950/20">
              <img src={bduLogo} alt="BDU logo" className="h-full w-full object-contain" />
            </div>
            <div className={sidebarCollapsed ? "md:hidden" : ""}>
              <p className="text-[10px] font-black tracking-[0.2em] uppercase text-emerald-200">BDU</p>
              <b className="text-sm">Smart Store</b>
              <p className="text-xs text-emerald-100/80">Management System</p>
            </div>
          </div>
          <div className={`mt-3 flex items-center justify-between px-1 ${sidebarCollapsed ? "md:hidden" : ""}`}>
            <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-300">System admin</span>
            <span className="flex items-center gap-1.5 rounded-full border border-blue-300/25 bg-blue-400/10 px-2 py-0.5 text-[9px] font-bold text-blue-200">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-300" />
              Secure
            </span>
          </div>
        </div>
        <nav className={`min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 py-3 ${sidebarCollapsed ? "md:px-1.5" : ""}`}>
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => navigateToAdminSection(label)}
              aria-current={activeNav === label ? "page" : undefined}
              aria-label={label}
              title={sidebarCollapsed ? label : undefined}
              className={`group relative flex w-full items-center gap-3 rounded-xl px-4 py-2 text-left text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-200 ${sidebarCollapsed ? "md:justify-center md:px-2" : ""} ${activeNav === label ? "bg-[#2563eb] text-white shadow-[0_8px_20px_rgba(37,99,235,0.28),inset_0_0_0_1px_rgba(191,219,254,0.4)]" : "text-emerald-50/85 hover:bg-white/10 hover:text-white"}`}
            >
              {activeNav === label && <span className="absolute left-0 h-6 w-1 rounded-r-full bg-blue-200" aria-hidden="true" />}
              <Icon className={`h-4 w-4 ${activeNav === label ? "text-blue-100" : "text-emerald-200/80 group-hover:text-white"}`} />
              <span className={sidebarCollapsed ? "md:hidden" : ""}>{label}</span>
            </button>
          ))}
        </nav>
        <div className={`relative mt-auto h-16 shrink-0 overflow-hidden border-t border-white/15 ${sidebarCollapsed ? "md:hidden" : ""}`}>
          <img src={adminCampus} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-[center_55%] opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#041a3d] via-[#062b58]/75 to-transparent" />
          <div className="absolute bottom-2 left-3 text-[9px] font-semibold text-white">
            <p className="font-black uppercase tracking-[0.14em] text-amber-300">Bahir Dar University</p>
            <p className="mt-1 text-white/90">Smart Store for a smarter future</p>
          </div>
        </div>
      </aside>
      <motion.main initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
        <header className="ux-topbar relative z-50 flex min-h-[88px] shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 lg:px-8 xl:flex-nowrap">
          <div className="flex items-center gap-4">
            <button type="button" onClick={toggleSidebar} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label={sidebarCollapsed ? "Expand admin navigation" : "Toggle admin navigation"} title={sidebarCollapsed ? "Expand navigation" : "Toggle navigation"}>
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className="ux-breadcrumb"><span>Dashboard</span><span>›</span><span className="current">{activeNav}</span></div>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">{activeNav === "Dashboard" ? "Admin Dashboard" : activeNav}</h1>
              <p className="mt-1 text-sm text-slate-500">
                Welcome back, {displayName}!
              </p>
            </div>
          </div>
          <div ref={adminSearchRef} className="relative order-3 w-full xl:order-none xl:min-w-[220px] xl:max-w-[500px] xl:flex-1">
            <form
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                if (adminSearchResults[0]) selectAdminSearchResult(adminSearchResults[0].destination);
              }}
            >
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-700" aria-hidden="true" />
              <input
                type="search"
                value={adminSearchQuery}
                onChange={(event) => {
                  setAdminSearchQuery(event.target.value);
                  setAdminSearchOpen(true);
                }}
                onFocus={() => setAdminSearchOpen(true)}
                placeholder="Search requests, documents..."
                aria-label="Search Admin pages, requests, and documents"
                aria-expanded={adminSearchOpen && Boolean(adminSearchQuery.trim())}
                aria-controls="admin-workspace-search-results"
                className="h-11 w-full rounded-full border border-blue-100 bg-gradient-to-r from-[#f1f6ff] to-[#e9f1ff] pl-11 pr-4 text-xs font-medium text-slate-700 shadow-inner outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100"
              />
            </form>
            {adminSearchOpen && adminSearchQuery.trim() && (
              <div id="admin-workspace-search-results" role="listbox" className="absolute left-0 right-0 top-[calc(100%+8px)] z-[70] overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/15">
                {adminSearchResults.length ? adminSearchResults.map((result) => (
                  <button
                    key={result.key}
                    type="button"
                    role="option"
                    aria-selected="false"
                    onClick={() => selectAdminSearchResult(result.destination)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <span className="min-w-0">
                      <b className="block truncate text-xs text-slate-800">{result.title}</b>
                      <small className="mt-0.5 block truncate text-[10px] text-slate-500">{result.detail}</small>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                  </button>
                )) : (
                  <p className="px-3 py-4 text-center text-xs text-slate-500">
                    {dashboardLoading ? "Loading recent records..." : "No matching Admin pages or recent records."}
                  </p>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-2.5 rounded-2xl border border-emerald-200 bg-white px-3 py-1.5 shadow-sm md:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Clock3 className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-[5rem]">
                <time dateTime={clockNow.toISOString()} className="block text-sm font-extrabold leading-5 text-slate-900">
                  {clockNow.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                </time>
                <span className="block text-[10px] font-medium text-slate-500">
                  {clockNow.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRefreshKey((value) => value + 1)}
              className="hidden h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:flex"
              disabled={dashboardLoading}
              aria-label="Refresh dashboard data"
              title="Refresh dashboard data"
            >
              <RefreshCw className={`h-5 w-5 ${dashboardLoading ? "animate-spin" : ""}`} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => { setActiveNav("Notifications"); setProfileOpen(false); }}
              className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              aria-label={`Open notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ""}`}
              title="Notifications"
            >
              <Bell className="h-5 w-5 text-slate-700" />
              {unreadNotifications > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-500 px-1.5 py-0.5 text-center text-[10px] font-bold text-white">{unreadNotifications}</span>}
            </button>
            <div ref={profileMenuRef} className="relative flex items-center gap-1">
              <ClerkProfileAvatar
                displayName={displayName}
                profileLabel="Administrator"
                storageKey={ADMIN_PROFILE_PHOTO_KEY}
                updatedEvent={ADMIN_PHOTO_UPDATED_EVENT}
                onPhotoChange={saveAdminPhoto}
                className="h-10 w-10 border-emerald-200 bg-emerald-50 text-emerald-800"
              />
              <button
                ref={profileTriggerRef}
                type="button"
                onClick={() => setProfileOpen((value) => !value)}
                className="flex h-12 w-8 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                aria-expanded={profileOpen}
                aria-controls="admin-profile-menu"
                aria-label={`${displayName}, administrator account menu`}
              >
                <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </button>
              {profileOpen && (
                <div id="admin-profile-menu" className="absolute right-0 top-full z-[60] mt-2 flex max-h-[calc(100vh-6rem)] w-72 max-w-[calc(100vw-1rem)] flex-col gap-1 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                  <div className="flex items-center gap-3 border-b border-slate-100 px-2 py-3">
                    <ClerkProfileAvatar
                      displayName={displayName}
                      profileLabel="Administrator"
                      storageKey={ADMIN_PROFILE_PHOTO_KEY}
                      updatedEvent={ADMIN_PHOTO_UPDATED_EVENT}
                      onPhotoChange={saveAdminPhoto}
                      className="h-12 w-12 border-emerald-200 bg-emerald-50 text-emerald-800"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{displayName}</p>
                      <p className="text-xs font-medium text-slate-500">Administrator account</p>
                      <p className="truncate text-xs text-slate-500">{user?.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setActiveNav("Notifications"); setProfileOpen(false); }}
                    className="rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
                  >
                    Notifications
                  </button>
                  <button
                    type="button"
                    onClick={() => { setActiveNav("Profile"); setProfileOpen(false); }}
                    className="rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
                  >
                    Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => { setActiveNav("System Settings"); setProfileOpen(false); }}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
                  >
                    <Settings className="h-4 w-4" />
                    System Settings
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <div className="px-2 py-2">
                    <LanguageSwitcher variant="segmented" />
                  </div>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-600"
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
          ) : activeNav === "Newsletter" ? (
            <AdminViewErrorBoundary>
              <NewsletterManagementView />
            </AdminViewErrorBoundary>
          ) : activeNav === "Roles & Permissions" ? (
            <RolesPermissionsView />
          ) : activeNav === "Items Management" ? (
            <ItemsManagementView onNavigate={setActiveNav} />
          ) : activeNav === "Categories" ? (
            <CategoriesManagementView />
          ) : activeNav === "System Settings" ? (
            <SystemSettingsView />
          ) : activeNav === "Audit Logs" ? (
            <AuditLogsView />
          ) : activeNav === "Request Tracking" ? (
            <MaterialRequestTracking showAccessDetails />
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
            <AdminProfileView />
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
