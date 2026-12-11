import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  ClipboardCheck,
  Clock3,
  Eye,
  FileText,
  FileSpreadsheet,
  FileWarning,
  Filter,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { decideRequest, getHeadRequests } from "../../services/requestService";
import SmartCopilotPanel from "../SmartCopilotPanel";
import NotificationsView from "../admin/NotificationsView";
import bduLogo from "../../assets/logo.png";
import { DEPARTMENTS, REQUEST_STATUS } from "../../utils/constants";
import HeadPendingRequestsWorkspace from "./HeadPendingRequestsWorkspace";
import HeadAllRequestsWorkspace from "./HeadAllRequestsWorkspace";
import HeadApprovedRequestsWorkspace from "./HeadApprovedRequestsWorkspace";
import HeadRejectedRequestsWorkspace from "./HeadRejectedRequestsWorkspace";
import HeadReportsWorkspace from "./HeadReportsWorkspace";
import HeadProfileImageSettingsWorkspace from "./HeadProfileImageSettingsWorkspace";
import HeadNotificationsWorkspace from "./HeadNotificationsWorkspace";
import HeadSharedFooter from "./HeadSharedFooter";
import InventoryAdjustmentWorkflow from "../../pages/InventoryAdjustmentWorkflow";
import MaterialLossReportsPage from "../../pages/MaterialLossReportsPage";

const navItems = [
  ["Dashboard", LayoutDashboard],
  ["Pending Requests", Clock3],
  ["Stock Edit Approvals", ClipboardCheck],
  ["All Requests", FileText],
  ["Approved Requests", CheckCircle2],
  ["Rejected Requests", XCircle],
  ["Reports", FileSpreadsheet],
  ["Loss Reports", FileWarning],
  ["Profile", UserRound],
  ["Notifications", Bell],
];

function getStoredHeadProfileAvatar() {
  if (typeof window === "undefined") return "";

  try {
    return localStorage.getItem("headProfileAvatar") || "";
  } catch {
    return "";
  }
}

function StatCard({ title, value, subtitle, icon: Icon, tone }) {
  const chipStyle =
    tone === "text-purple-600"
      ? "bg-violet-100 text-violet-700"
      : tone === "text-emerald-600"
        ? "bg-emerald-100 text-emerald-700"
        : tone === "text-red-600"
          ? "bg-red-100 text-red-700"
          : "bg-blue-100 text-blue-700";

  return (
    <div className="rounded-[24px] border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm shadow-slate-200/60 transition-transform duration-200 hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className={`inline-flex rounded-full px-2 py-1 text-[10px] font-bold ${chipStyle}`}>
            {title}
          </div>
          <p className="mt-3 text-3xl font-black tracking-tight text-slate-900">{value}</p>
          <p className="mt-2 text-[11px] text-slate-600">{subtitle}</p>
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${chipStyle}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
function StatusDonut({ approved = 0, pending = 0, rejected = 0 }) {
  const total = approved + pending + rejected;
  const approvedEnd = total ? (approved / total) * 100 : 0;
  const pendingEnd = total ? approvedEnd + (pending / total) * 100 : 0;
  return (
    <div className="flex items-center gap-6">
      <div
        className="relative h-36 w-36 shrink-0 rounded-full"
        style={{
          background:
            `conic-gradient(#2f9e52 0 ${approvedEnd}%, #f59e0b ${approvedEnd}% ${pendingEnd}%, #dc3545 ${pendingEnd}% 100%)`,
        }}
      >
        <div className="absolute inset-8 flex flex-col items-center justify-center rounded-full bg-white">
          <strong className="text-xl">{total}</strong>
          <span className="text-[10px] text-slate-500">Total</span>
        </div>
      </div>
      <div className="space-y-3 text-[11px]">
        <p>
          <i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-emerald-600" />
          Approved <b className="ml-2">{approved}</b>
        </p>
        <p>
          <i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />
          Pending <b className="ml-2">{pending}</b>
        </p>
        <p>
          <i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-red-600" />
          Rejected <b className="ml-2">{rejected}</b>
        </p>
      </div>
    </div>
  );
}
function TrendChart({ requests = [] }) {
  const now = new Date();
  const bucket = (statuses) => [0, 1, 2, 3, 4].map((weekIndex) => requests.filter((request) => {
    const ageInDays = Math.floor((now.getTime() - new Date(request.requestDate || request.createdAt).getTime()) / 86400000);
    return statuses.includes(request.status) && ageInDays >= (4 - weekIndex) * 7 && ageInDays < (5 - weekIndex) * 7;
  }).length);
  const series = [["#2f9e52", bucket([REQUEST_STATUS.HEAD_APPROVED])], ["#f59e0b", bucket([REQUEST_STATUS.PENDING_HEAD_APPROVAL, REQUEST_STATUS.RETURNED_FOR_CORRECTION])], ["#dc3545", bucket([REQUEST_STATUS.HEAD_REJECTED])]];
  const maximum = Math.max(...series.flatMap(([, values]) => values), 1);
  return (
    <div>
      <div className="relative h-40 border-b border-slate-200">
        <div className="absolute inset-x-0 top-0 flex justify-between text-[10px] text-slate-500">
          <span>20</span>
          <span>15</span>
          <span>10</span>
          <span>5</span>
          <span>0</span>
        </div>
        <svg viewBox="0 0 260 130" className="h-full w-full pt-3">
          {[20, 48, 76, 104, 130].map((y) => (
            <line key={y} x1="0" x2="260" y1={y} y2={y} stroke="#e2e8f0" />
          ))}
          {series.map(([color, values]) => {
            const points = values.map((value, index) => `${index * 62 + 8},${130 - (value / maximum) * 90}`).join(" ");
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
                  return (
                    <circle key={point} cx={x} cy={y} r="3" fill={color} />
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-2 flex justify-around text-[10px] text-slate-500">
        {[1, 2, 3, 4, 5].map((week) => (
          <span key={week}>Week {week}</span>
        ))}
      </div>
      <div className="mt-3 flex justify-center gap-4 text-[10px]">
                <span>
          <i className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-600" />
          Approved
        </span>
        <span>
          <i className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-500" />
          Pending
        </span>
        <span>
          <i className="mr-1 inline-block h-2 w-2 rounded-full bg-red-600" />
          Rejected
        </span>
      </div>
    </div>
  );
}
function Priority({ value }) {
  const tone =
    value === "High"
      ? "bg-red-100 text-red-600"
      : value === "Medium"
        ? "bg-amber-100 text-amber-600"
        : "bg-emerald-100 text-emerald-600";
  return (
    <span className={`rounded px-2 py-1 text-[10px] font-bold ${tone}`}>
      {value}
    </span>
  );
}
function Decision({ value }) {
  return (
    <span
      className={`rounded px-2 py-1 text-[10px] font-bold ${value === "Approved" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}
    >
      {value}
    </span>
  );
}

function mapRequestForDashboard(request) {
  const requestItems = request.items?.map((item) => `${item.item?.name || "Material"} (${item.requestedQuantity || 0})`).join(", ") || "Material request";
  const quantity = request.quantitySummary?.requestedQuantity || request.items?.reduce((total, item) => total + Number(item.requestedQuantity || 0), 0) || 0;
  const requestDate = new Date(request.createdAt || request.updatedAt || Date.now()).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  return [request._id, request.requestedBy?.name || request.requester?.name || "Unknown requester", requestItems, String(quantity), requestDate, request.priority || "Medium", request.items || [], request.department || "Unassigned"];
}

function mapDecisionForDashboard(request) {
  const requestDate = new Date(request.updatedAt || request.createdAt || Date.now()).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const status = request.status === REQUEST_STATUS.HEAD_APPROVED ? "Approved" : request.status === REQUEST_STATUS.HEAD_REJECTED ? "Rejected" : request.status;
  return [request.requestId || request._id, status, request.items?.[0]?.item?.name || "Material request", requestDate];
}

function mapScopedRequestRow(request) {
  const status = request.status === REQUEST_STATUS.PENDING_HEAD_APPROVAL
    ? "Pending"
    : request.status === REQUEST_STATUS.HEAD_APPROVED
      ? "Approved"
      : request.status === REQUEST_STATUS.HEAD_REJECTED
        ? "Rejected"
        : request.status;
  const item = request.items?.[0];
  return [
    request.requestId || request._id,
    request.requester?.name || request.requestedBy?.name || "Unknown requester",
    request.department || "Unassigned",
    item?.item?.name || "Material request",
    String(request.quantitySummary?.requestedQuantity || 0),
    status,
    new Date(request.requestDate || request.createdAt).toLocaleString(),
  ];
}

/*  [
    "REQ-2025-0012",
    "Abebe Kebede",
    "Administration",
    "A4 Paper (ream)",
    "10",
    "Pending",
    "11 May 2025 10:15 AM",
  ],
  [
    "REQ-2025-0013",
    "Selam Tesfaye",
    "Finance",
    "Blue Pen (pcs)",
    "30",
    "Pending",
    "11 May 2025 10:10 AM",
  ],
  [
    "REQ-2025-0014",
    "Yohanes A.",
    "ICT",
    "Toner Cartridge",
    "1",
    "Pending",
    "11 May 2025 09:55 AM",
  ],
  [
    "REQ-2025-0015",
    "Hana Getachew",
    "Administration",
    "Stapler Pin (box)",
    "2",
    "Pending",
    "11 May 2025 09:45 AM",
  ],
  [
    "REQ-2025-0016",
    "Tigist M.",
    "HR",
    "File Folder (pcs)",
    "6",
    "Pending",
    "10 May 2025 03:20 PM",
  ],
  [
    "REQ-2025-0017",
    "Kebede M.",
    "Finance",
    "Marker Pen (pcs)",
    "12",
    "Pending",
    "10 May 2025 02:45 PM",
  ],
  [
    "REQ-2025-0018",
    "Meseret A.",
    "ICT",
    "Sticky Notes (pad)",
    "5",
    "Pending",
    "09 May 2025 11:25 AM",
  ],
  [
    "REQ-2025-0009",
    "Daniel T.",
    "Administration",
    "A4 Paper (ream)",
    "20",
    "Approved",
    "09 May 2025 10:40 AM",
  ],
  [
    "REQ-2025-0010",
    "Rahel K.",
    "Finance",
    "Blue Pen (pcs)",
    "15",
    "Approved",
    "09 May 2025 09:50 AM",
  ],
  [
    "REQ-2025-0011",
    "Isay E.",
    "ICT",
    "Toner Cartridge",
    "2",
    "Approved",
    "08 May 2025 04:10 PM",
  ],
  [
    "REQ-2025-0007",
    "Mekonnen T.",
    "HR",
    "Stapler Pin (box)",
    "3",
    "Approved",
    "08 May 2025 03:30 PM",
  ],
  [
    "REQ-2025-0006",
    "Bethelehem A.",
    "Administration",
    "File Folder (pcs)",
    "10",
    "Approved",
    "07 May 2025 02:15 PM",
  ],
  [
    "REQ-2025-0005",
    "Eyob T.",
    "Finance",
    "Marker Pen (pcs)",
    "25",
    "Approved",
    "07 May 2025 11:30 AM",
  ],
  [
    "REQ-2025-0003",
    "Lidiya A.",
    "ICT",
    "A4 Paper (ream)",
    "5",
    "Rejected",
    "06 May 2025 04:20 PM",
  ],
  [
    "REQ-2025-0004",
    "Natnael B.",
    "HR",
    "Toner Cartridge",
    "1",
    "Rejected",
    "06 May 2025 03:10 PM",
  ],
  [
    "REQ-2025-0002",
    "Samson D.",
    "Finance",
    "Blue Pen (pcs)",
    "10",
    "Rejected",
    "05 May 2025 02:00 PM",
  ],
  [
    "REQ-2025-0001",
    "Fitsum G.",
    "Administration",
    "Stapler Pin (box)",
    "2",
    "Rejected",
    "05 May 2025 10:45 AM",
  ],
]; */

function RequestStatus({ value }) {
  const tone =
    value === "Approved"
      ? "bg-emerald-50 text-emerald-700 border-emerald-100"
      : value === "Rejected"
        ? "bg-red-50 text-red-700 border-red-100"
        : "bg-amber-50 text-amber-700 border-amber-100";
  return (
    <span
      className={`rounded-md border px-2 py-1 text-[10px] font-bold ${tone}`}
    >
      {value}
    </span>
  );
}

function AllRequestsView({ activeNav, onNavigate, onLogout, allRequests: scopedRequests = [] }) {
  const allRequests = scopedRequests;
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All Statuses");
  const visibleRequests = allRequests.filter(
    (request) =>
      `${request.join(" ")}`.toLowerCase().includes(query.toLowerCase()) &&
      (status === "All Statuses" || request[5] === status),
  );
  return (
    <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
      <aside className="hidden w-60 shrink-0 flex-col bg-[#281b4d] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-4 py-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-sm font-bold">BDU Smart Store</p>
            <p className="text-[11px] text-purple-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-2 px-3 py-6">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-3.5 text-left text-xs font-semibold ${activeNav === label ? "bg-[#7134c5] text-white shadow-sm" : "text-purple-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
              {label === "Pending Requests" && (
                <span className="ml-auto rounded-full bg-[#8c4ee0] px-2 py-0.5 text-[10px]">
                  7
                </span>
              )}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={onLogout}
          className="mx-4 mb-6 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-xs font-semibold text-white hover:text-purple-200"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </aside>
      <main className="min-w-0 flex-1">
        <header className="flex h-[80px] items-center justify-between border-b border-slate-200 bg-white px-6 lg:px-10">
          <div className="flex items-center gap-4">
            <Menu className="h-5 w-5" />
            <div>
              <h1 className="text-xl font-extrabold text-[#2b2050]">
                All Requests
              </h1>
              <p className="text-xs text-slate-500">
                View and manage all requests in the system.
              </p>
            </div>
          </div>
          <div className="hidden items-center gap-2 text-[10px] sm:flex">
            <CalendarDays className="h-4 w-4" />
            <b>May 11, 2025</b>
          </div>
        </header>
        <section className="px-6 py-6 lg:px-10">
          <div className="mx-auto max-w-[1280px] space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Total Requests"
                value="35"
                subtitle="This Month"
                icon={FileText}
                tone="text-violet-700"
              />
              <StatCard
                title="Approved"
                value="25"
                subtitle="71.43%"
                icon={CheckCircle2}
                tone="text-emerald-700"
              />
              <StatCard
                title="Rejected"
                value="3"
                subtitle="8.57%"
                icon={XCircle}
                tone="text-red-600"
              />
              <StatCard
                title="Pending"
                value="7"
                subtitle="20.00%"
                icon={Clock3}
                tone="text-amber-600"
              />
            </div>
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4">
                <div>
                  <h2 className="text-sm font-extrabold text-[#2b2050]">
                    All Requests List
                  </h2>
                  <p className="mt-1 text-[10px] text-slate-500">
                    Search, filter, and review the complete request history.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="relative">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search requests..."
                      className="h-8 w-48 rounded-lg border border-slate-200 pl-8 pr-3 text-[10px] outline-none focus:border-violet-500"
                    />
                  </label>
                  <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    className="h-8 rounded-lg border border-slate-200 px-2 text-[10px] outline-none"
                  >
                    <option>All Statuses</option>
                    <option>Pending</option>
                    <option>Approved</option>
                    <option>Rejected</option>
                  </select>
                  <button
                    type="button"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 text-[10px] font-bold text-slate-600"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Export
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left text-[10px]">
                  <thead className="bg-[#faf9ff] text-[10px] font-bold text-slate-500">
                    <tr>
                      {[
                        "Request ID",
                        "Requested By",
                        "Department",
                        "Item",
                        "Qty",
                        "Status",
                        "Requested On",
                        "Action",
                      ].map((heading) => (
                        <th key={heading} className="px-3 py-3">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRequests.map(
                      ([
                        id,
                        requester,
                        department,
                        item,
                        quantity,
                        requestStatus,
                        requestedOn,
                      ]) => (
                        <tr
                          key={id}
                          className="border-t border-slate-100 hover:bg-violet-50/30"
                        >
                          <td className="px-3 py-2.5 font-bold text-slate-800">
                            {id}
                          </td>
                          <td className="px-3 py-2.5">{requester}</td>
                          <td className="px-3 py-2.5">{department}</td>
                          <td className="px-3 py-2.5">{item}</td>
                          <td className="px-3 py-2.5">{quantity}</td>
                          <td className="px-3 py-2.5">
                            <RequestStatus value={requestStatus} />
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">
                            {requestedOn}
                          </td>
                          <td className="px-3 py-2.5">
                            <button
                              type="button"
                              className="rounded-md p-1 text-blue-600 hover:bg-blue-50"
                              aria-label={`View ${id}`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">
                Showing {visibleRequests.length} of {allRequests.length}{" "}
                requests
              </div>
            </section>
            <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="mb-3 text-xs font-extrabold text-[#2b2050]">
                  Requests Trend (This Month)
                </h3>
                <TrendChart />
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="mb-5 text-xs font-extrabold text-[#2b2050]">
                  Requests by Status (This Month)
                </h3>
                <StatusDonut />
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="text-xs font-extrabold text-[#2b2050]">
                  Top Requested Items (This Month)
                </h3>
                <ol className="mt-5 space-y-3 text-[10px]">
                  {[
                    "A4 Paper (ream)",
                    "Blue Pen (pcs)",
                    "Stapler Pin (box)",
                    "File Folder (pcs)",
                    "Toner Cartridge",
                  ].map((item, index) => (
                    <li key={item} className="flex justify-between gap-3">
                      <span>
                        <b className="mr-2">{index + 1}.</b>
                        {item}
                      </span>
                      <b>{[18, 15, 9, 6, 5][index]}</b>
                    </li>
                  ))}
                </ol>
                <button
                  type="button"
                  className="mt-5 w-full text-right text-[10px] font-bold text-violet-700"
                >
                  View Full Report
                </button>
              </section>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function ApprovedRequestsView({ activeNav, onNavigate, onLogout, allRequests: scopedRequests = [] }) {
  const allRequests = scopedRequests;
  const [query, setQuery] = useState("");
  const approved = allRequests.filter(
    (request) =>
      request[5] === "Approved" &&
      `${request.join(" ")}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
      <aside className="hidden w-60 shrink-0 flex-col bg-[#281b4d] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/15 px-4 py-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-white p-1">
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-sm font-bold">BDU Smart Store</p>
            <p className="text-[11px] text-purple-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-2 px-3 py-6">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-3.5 text-left text-xs font-semibold ${activeNav === label ? "bg-[#7134c5] text-white shadow-sm" : "text-purple-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
              {label === "Pending Requests" && (
                <span className="ml-auto rounded-full bg-[#8c4ee0] px-2 py-0.5 text-[10px]">
                  7
                </span>
              )}
              {label === "Notifications" && (
                <span className="ml-auto rounded-full bg-[#8c4ee0] px-2 py-0.5 text-[10px]">12</span>
              )}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={onLogout}
          className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold text-white hover:text-purple-200"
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
              <h1 className="text-xl font-extrabold text-[#2b2050]">
                Approved Requests
              </h1>
              <p className="text-[11px] text-slate-500">
                View and manage all approved requests.
              </p>
            </div>
          </div>
          <div className="hidden items-center gap-2 text-[10px] sm:flex">
            <CalendarDays className="h-4 w-4" />
            <b>May 11, 2025</b>
          </div>
        </header>
        <section className="px-5 py-6 lg:px-8">
          <div className="mx-auto max-w-[1280px] space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Approved Requests"
                value="25"
                subtitle="This Month"
                icon={CheckCircle2}
                tone="text-emerald-700"
              />
              <StatCard
                title="Total Requests"
                value="35"
                subtitle="This Month"
                icon={FileText}
                tone="text-blue-700"
              />
              <StatCard
                title="Pending Requests"
                value="7"
                subtitle="This Month"
                icon={Clock3}
                tone="text-amber-600"
              />
              <StatCard
                title="Rejected Requests"
                value="3"
                subtitle="This Month"
                icon={XCircle}
                tone="text-red-600"
              />
            </div>
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4">
                <div>
                  <h2 className="text-sm font-extrabold text-[#2b2050]">
                    Approved Requests List
                  </h2>
                  <p className="mt-1 text-[10px] text-slate-500">
                    Requests approved by the Head and ready for the next
                    workflow stage.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="relative">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search requests..."
                      className="h-8 w-48 rounded-lg border border-slate-200 pl-8 pr-3 text-[10px] outline-none focus:border-violet-500"
                    />
                  </label>
                  <button
                    type="button"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 text-[10px] font-bold text-slate-600"
                  >
                    <Filter className="h-3.5 w-3.5" />
                    Filter
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 text-[10px] font-bold text-slate-600"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Export
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1050px] text-left text-[10px]">
                  <thead className="bg-emerald-50/50 text-[10px] font-bold text-emerald-900">
                    <tr>
                      {[
                        "Request ID",
                        "Requested By",
                        "Department",
                        "Item",
                        "Qty",
                        "Approved By",
                        "Approved On",
                        "Action",
                      ].map((heading) => (
                        <th key={heading} className="px-3 py-3">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {approved.map(
                      ([
                        id,
                        requester,
                        department,
                        item,
                        quantity,
                        ,
                        approvedOn,
                      ]) => (
                        <tr
                          key={id}
                          className="border-t border-slate-100 hover:bg-emerald-50/30"
                        >
                          <td className="px-3 py-2.5 font-bold text-slate-800">
                            {id}
                          </td>
                          <td className="px-3 py-2.5">{requester}</td>
                          <td className="px-3 py-2.5">{department}</td>
                          <td className="px-3 py-2.5">{item}</td>
                          <td className="px-3 py-2.5">{quantity}</td>
                          <td className="px-3 py-2.5">Dr. Melese (Head)</td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">
                            {approvedOn}
                          </td>
                          <td className="px-3 py-2.5">
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 rounded-md border border-blue-100 px-2 py-1 text-[10px] font-bold text-blue-600 hover:bg-blue-50"
                              aria-label={`View ${id}`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </button>
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">
                Showing {approved.length} of 25 requests
              </div>
            </section>
            <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="mb-3 text-xs font-extrabold text-[#2b2050]">
                  Approved Requests Trend (This Month)
                </h3>
                <TrendChart />
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="mb-5 text-xs font-extrabold text-[#2b2050]">
                  Approvals by Department (This Month)
                </h3>
                <StatusDonut />
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="text-xs font-extrabold text-[#2b2050]">
                  Top Approved Items (This Month)
                </h3>
                <ol className="mt-5 space-y-3 text-[10px]">
                  {[
                    "A4 Paper (ream)",
                    "Blue Pen (pcs)",
                    "Toner Cartridge",
                    "File Folder (pcs)",
                    "Marker Pen (pcs)",
                  ].map((item, index) => (
                    <li key={item} className="flex justify-between gap-3">
                      <span>
                        <b className="mr-2">{index + 1}.</b>
                        {item}
                      </span>
                      <b>{[9, 7, 5, 4, 3][index]}</b>
                    </li>
                  ))}
                </ol>
                <button
                  type="button"
                  className="mt-5 w-full text-right text-[10px] font-bold text-violet-700"
                >
                  View Full Report
                </button>
              </section>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

const rejectionReasons = {
  "REQ-2025-0003": "Quantity exceeds the monthly limit.",
  "REQ-2025-0002": "Item not required at the moment.",
  "REQ-2025-0001": "Available in stock. Not necessary.",
};

function RejectedRequestsView({ activeNav, onNavigate, onLogout, allRequests: scopedRequests = [] }) {
  const allRequests = scopedRequests;
  const [query, setQuery] = useState("");
  const rejected = allRequests.filter(
    (request) =>
      request[5] === "Rejected" &&
      `${request.join(" ")} ${rejectionReasons[request[0]]}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#281b4d] text-white lg:flex">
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
            <p className="text-[10px] text-purple-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[11px] font-semibold ${activeNav === label ? "bg-[#d72f50] text-white shadow-sm" : "text-purple-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
              {label === "Pending Requests" && (
                <span className="ml-auto rounded-full bg-[#8c4ee0] px-2 py-0.5 text-[10px]">
                  7
                </span>
              )}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={onLogout}
          className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold text-white hover:text-purple-200"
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
              <h1 className="text-xl font-extrabold text-[#2b2050]">
                Rejected Requests
              </h1>
              <p className="text-[11px] text-slate-500">
                View and manage all rejected requests.
              </p>
            </div>
          </div>
          <div className="hidden items-center gap-2 text-[10px] sm:flex">
            <CalendarDays className="h-4 w-4" />
            <b>May 11, 2025</b>
          </div>
        </header>
        <section className="px-5 py-6 lg:px-8">
          <div className="mx-auto max-w-[1280px] space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Rejected Requests"
                value="3"
                subtitle="This Month"
                icon={XCircle}
                tone="text-red-600"
              />
              <StatCard
                title="Total Requests"
                value="35"
                subtitle="This Month"
                icon={FileText}
                tone="text-blue-700"
              />
              <StatCard
                title="Approved Requests"
                value="25"
                subtitle="This Month"
                icon={CheckCircle2}
                tone="text-emerald-700"
              />
              <StatCard
                title="Pending Requests"
                value="7"
                subtitle="This Month"
                icon={Clock3}
                tone="text-amber-600"
              />
            </div>
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4">
                <div>
                  <h2 className="text-sm font-extrabold text-[#2b2050]">
                    Rejected Requests List
                  </h2>
                  <p className="mt-1 text-[10px] text-slate-500">
                    Review decisions and recorded rejection reasons.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="relative">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search requests..."
                      className="h-8 w-48 rounded-lg border border-slate-200 pl-8 pr-3 text-[10px] outline-none focus:border-red-500"
                    />
                  </label>
                  <button
                    type="button"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 text-[10px] font-bold text-slate-600"
                  >
                    <Filter className="h-3.5 w-3.5" />
                    Filter
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 text-[10px] font-bold text-slate-600"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Export
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1120px] text-left text-[10px]">
                  <thead className="bg-red-50/60 text-[10px] font-bold text-red-900">
                    <tr>
                      {[
                        "Request ID",
                        "Requested By",
                        "Department",
                        "Item",
                        "Qty",
                        "Rejected By",
                        "Rejected On",
                        "Reason",
                        "Action",
                      ].map((heading) => (
                        <th key={heading} className="px-3 py-3">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rejected.map(
                      ([
                        id,
                        requester,
                        department,
                        item,
                        quantity,
                        ,
                        rejectedOn,
                      ]) => (
                        <tr
                          key={id}
                          className="border-t border-slate-100 hover:bg-red-50/30"
                        >
                          <td className="px-3 py-3 font-bold text-slate-800">
                            {id}
                          </td>
                          <td className="px-3 py-3">{requester}</td>
                          <td className="px-3 py-3">{department}</td>
                          <td className="px-3 py-3">{item}</td>
                          <td className="px-3 py-3">{quantity}</td>
                          <td className="px-3 py-3">Dr. Melese (Head)</td>
                          <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                            {rejectedOn}
                          </td>
                          <td className="max-w-[150px] px-3 py-3">
                            <span className="inline-block rounded-md border border-red-100 bg-red-50 px-2 py-1 leading-relaxed text-red-700">
                              {rejectionReasons[id]}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 rounded-md border border-red-100 px-2 py-1 text-[10px] font-bold text-red-600 hover:bg-red-50"
                              aria-label={`View ${id}`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </button>
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">
                Showing {rejected.length} of 3 requests
              </div>
            </section>
            <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="mb-3 text-xs font-extrabold text-[#2b2050]">
                  Rejected Requests Trend (This Month)
                </h3>
                <div className="flex h-40 items-center justify-center border-b border-slate-200">
                  <div className="flex items-end gap-8">
                    <span className="h-10 w-2 rounded-t bg-red-500" />
                    <span className="h-1 w-2 rounded-t bg-red-500" />
                    <span className="h-10 w-2 rounded-t bg-red-500" />
                    <span className="h-1 w-2 rounded-t bg-red-500" />
                    <span className="h-10 w-2 rounded-t bg-red-500" />
                    <span className="h-1 w-2 rounded-t bg-red-500" />
                  </div>
                </div>
                <p className="mt-3 text-center text-[10px] text-red-700">
                  Rejected Requests
                </p>
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="mb-5 text-xs font-extrabold text-[#2b2050]">
                  Rejection Reasons (This Month)
                </h3>
                <div className="flex items-center gap-5">
                  <div
                    className="relative h-32 w-32 shrink-0 rounded-full"
                    style={{
                      background:
                        "conic-gradient(#dc2626 0 33%, #f59e0b 33% 66%, #6d28d9 66% 100%)",
                    }}
                  >
                    <div className="absolute inset-8 flex flex-col items-center justify-center rounded-full bg-white">
                      <strong className="text-xl">3</strong>
                      <span className="text-[10px] text-slate-500">Total</span>
                    </div>
                  </div>
                  <div className="space-y-3 text-[10px]">
                    <p>
                      <i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-red-600" />
                      Quantity exceeds limit <b className="ml-1">1 (33%)</b>
                    </p>
                    <p>
                      <i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />
                      Item not required <b className="ml-1">1 (33%)</b>
                    </p>
                    <p>
                      <i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-violet-700" />
                      Available in stock <b className="ml-1">1 (33%)</b>
                    </p>
                  </div>
                </div>
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="text-xs font-extrabold text-[#2b2050]">
                  Top Rejected Items (This Month)
                </h3>
                <ol className="mt-5 space-y-4 text-[10px]">
                  {[
                    "A4 Paper (ream)",
                    "Blue Pen (pcs)",
                    "Stapler Pin (box)",
                  ].map((item, index) => (
                    <li key={item} className="flex justify-between gap-3">
                      <span>
                        <b className="mr-2">{index + 1}.</b>
                        {item}
                      </span>
                      <b>1</b>
                    </li>
                  ))}
                </ol>
                <button
                  type="button"
                  className="mt-5 w-full text-right text-[10px] font-bold text-red-700"
                >
                  View Full Report
                </button>
              </section>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function ReportsView({ activeNav, onNavigate, onLogout }) {
  const [department, setDepartment] = useState("All Departments");
  const [category, setCategory] = useState("All Categories");
  const [status, setStatus] = useState("All Status");
  return (
    <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#281b4d] text-white lg:flex">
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
            <p className="text-[10px] text-purple-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[11px] font-semibold ${activeNav === label ? "bg-[#7134c5] text-white shadow-sm" : "text-purple-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
              {label === "Pending Requests" && (
                <span className="ml-auto rounded-full bg-[#8c4ee0] px-2 py-0.5 text-[10px]">
                  7
                </span>
              )}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={onLogout}
          className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold text-white hover:text-purple-200"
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
              <h1 className="text-xl font-extrabold text-[#2b2050]">Reports</h1>
              <p className="text-[11px] text-slate-500">
                View and analyze request and inventory reports.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold sm:inline-flex">
              01 May 2025 - 11 May 2025
            </span>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-700"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export Report
            </button>
          </div>
        </header>
        <section className="px-5 py-6 lg:px-8">
          <div className="mx-auto max-w-[1280px] space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <StatCard
                title="Total Requests"
                value="35"
                subtitle="12% vs last 11 days"
                icon={FileText}
                tone="text-blue-700"
              />
              <StatCard
                title="Approved Requests"
                value="25"
                subtitle="14% vs last 11 days"
                icon={CheckCircle2}
                tone="text-emerald-700"
              />
              <StatCard
                title="Rejected Requests"
                value="3"
                subtitle="25% vs last 11 days"
                icon={XCircle}
                tone="text-red-600"
              />
              <StatCard
                title="Pending Requests"
                value="7"
                subtitle="12% vs last 11 days"
                icon={Clock3}
                tone="text-amber-600"
              />
              <StatCard
                title="Items Requested"
                value="86"
                subtitle="18% vs last 11 days"
                icon={Package}
                tone="text-violet-700"
              />
            </div>
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_auto_auto]">
                <label className="text-[10px] font-bold text-slate-600">
                  Department
                  <select
                    value={department}
                    onChange={(event) => setDepartment(event.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-normal outline-none focus:border-violet-500"
                  >
                    <option>All Departments</option>
                    <option>Administration</option>
                    <option>Finance</option>
                    <option>ICT</option>
                    <option>HR</option>
                    <option>Procurement</option>
                  </select>
                </label>
                <label className="text-[10px] font-bold text-slate-600">
                  Item Category
                  <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-normal outline-none focus:border-violet-500"
                  >
                    <option>All Categories</option>
                    <option>Stationery</option>
                    <option>Office Equipment</option>
                  </select>
                </label>
                <label className="text-[10px] font-bold text-slate-600">
                  Request Status
                  <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-normal outline-none focus:border-violet-500"
                  >
                    <option>All Status</option>
                    <option>Approved</option>
                    <option>Pending</option>
                    <option>Rejected</option>
                  </select>
                </label>
                <button
                  type="button"
                  className="mt-5 inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#3d207d] px-4 text-[10px] font-bold text-white"
                >
                  <Filter className="h-3.5 w-3.5" />
                  Apply Filters
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDepartment("All Departments");
                    setCategory("All Categories");
                    setStatus("All Status");
                  }}
                  className="mt-5 h-9 rounded-lg border border-slate-200 px-4 text-[10px] font-bold text-slate-600"
                >
                  Reset
                </button>
              </div>
            </section>
            <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="text-xs font-extrabold text-[#2b2050]">
                  Requests Trend
                </h2>
                <p className="mt-1 text-[10px] text-slate-500">
                  Number of requests over time
                </p>
                <div className="mt-4">
                  <TrendChart />
                </div>
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="text-xs font-extrabold text-[#2b2050]">
                  Requests by Status
                </h2>
                <p className="mt-1 text-[10px] text-slate-500">
                  Distribution of requests by status
                </p>
                <div className="mt-5">
                  <StatusDonut />
                </div>
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="text-xs font-extrabold text-[#2b2050]">
                  Requests by Department
                </h2>
                <p className="mt-1 text-[10px] text-slate-500">
                  Number of requests by department
                </p>
                <div className="mt-6 space-y-4 text-[10px]">
                  {[
                    ["Administration", 14],
                    ["Finance", 8],
                    ["ICT", 6],
                    ["HR", 4],
                    ["Procurement", 3],
                  ].map(([name, count]) => (
                    <div key={name} className="flex items-center gap-3">
                      <span className="w-20">{name}</span>
                      <div className="h-3 flex-1 rounded bg-blue-100">
                        <div
                          className="h-full rounded bg-blue-600"
                          style={{ width: `${count * 6}%` }}
                        />
                      </div>
                      <b>{count}</b>
                    </div>
                  ))}
                </div>
              </section>
            </div>
            <div className="grid gap-5 lg:grid-cols-3">
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="text-xs font-extrabold text-[#2b2050]">
                  Top Requested Items
                </h2>
                <table className="mt-4 w-full text-left text-[10px]">
                  <thead className="border-b border-slate-100 text-slate-500">
                    <tr>
                      <th className="py-2">#</th>
                      <th>Item</th>
                      <th>Total Qty</th>
                      <th>Requests</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ["A4 Paper (ream)", 28, 9],
                      ["Blue Pen (pcs)", 25, 7],
                      ["Toner Cartridge", 6, 5],
                      ["Stapler Pin (box)", 11, 4],
                      ["File Folder (pcs)", 10, 4],
                    ].map(([item, quantity, requests], index) => (
                      <tr key={item} className="border-b border-slate-50">
                        <td className="py-2">{index + 1}</td>
                        <td>{item}</td>
                        <td>{quantity}</td>
                        <td>{requests}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button
                  type="button"
                  className="mt-4 w-full text-right text-[10px] font-bold text-violet-700"
                >
                  View Full Report →
                </button>
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="text-xs font-extrabold text-[#2b2050]">
                  Recent Requests Overview
                </h2>
                <table className="mt-4 w-full text-left text-[10px]">
                  <thead className="border-b border-slate-100 text-slate-500">
                    <tr>
                      <th className="py-2">Status</th>
                      <th>Count</th>
                      <th>Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ["Approved", 25, "71.43%"],
                      ["Pending", 7, "20.00%"],
                      ["Rejected", 3, "8.57%"],
                    ].map(([label, count, percentage]) => (
                      <tr key={label} className="border-b border-slate-50">
                        <td className="py-2">{label}</td>
                        <td>{count}</td>
                        <td>{percentage}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="font-bold">
                      <td className="pt-3">Total</td>
                      <td className="pt-3">35</td>
                      <td className="pt-3">100%</td>
                    </tr>
                  </tfoot>
                </table>
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="text-xs font-extrabold text-[#2b2050]">
                  Requests by Month (This Year)
                </h2>
                <div className="mt-5 flex h-36 items-end justify-between gap-1 border-b border-slate-200 px-2">
                  {[
                    ["Jan", 18],
                    ["Feb", 22],
                    ["Mar", 27],
                    ["Apr", 31],
                    ["May", 35],
                    ["Jun", 28],
                    ["Jul", 24],
                    ["Aug", 21],
                    ["Sep", 26],
                    ["Oct", 23],
                    ["Nov", 19],
                    ["Dec", 17],
                  ].map(([month, count]) => (
                    <div
                      key={month}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-1 text-[8px] text-slate-500"
                    >
                      <b className="text-[9px] text-slate-700">{count}</b>
                      <div
                        className={`w-full max-w-4 rounded-t ${month === "May" ? "bg-violet-900" : "bg-violet-300"}`}
                        style={{ height: `${count * 3}px` }}
                      />
                      <span>{month}</span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="mt-4 w-full text-right text-[10px] font-bold text-violet-700"
                >
                  View Full Report →
                </button>
              </section>
            </div>
            <p className="text-[10px] text-slate-500">
              ⓘ Reports data is updated as of 11 May 2025 10:30 AM
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

function ProfileView({ activeNav, onNavigate, onLogout, displayName }) {
  const [tab, setTab] = useState("Personal Information");
  return (
    <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#281b4d] text-white lg:flex">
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
            <p className="text-[10px] text-purple-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[11px] font-semibold ${activeNav === label ? "bg-[#7134c5] text-white shadow-sm" : "text-purple-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
              {label === "Pending Requests" && (
                <span className="ml-auto rounded-full bg-[#8c4ee0] px-2 py-0.5 text-[10px]">
                  7
                </span>
              )}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={onLogout}
          className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold text-white hover:text-purple-200"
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
              <h1 className="text-xl font-extrabold text-[#2b2050]">
                Head (Approver) Profile
              </h1>
              <p className="text-[11px] text-slate-500">
                Dashboard <span className="mx-1 text-slate-300">›</span> Profile
              </p>
            </div>
          </div>
          <div className="flex items-center gap-5">
            <div className="hidden items-center gap-2 text-[10px] sm:flex">
              <CalendarDays className="h-4 w-4" />
              <b>May 11, 2025</b>
              <span className="text-slate-400">Sunday</span>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-sm font-extrabold text-violet-800">
              DM
            </div>
            <div className="hidden text-[10px] sm:block">
              <b>{displayName}</b>
              <span className="block text-slate-500">Head (Approver)</span>
            </div>
          </div>
        </header>
        <section className="px-5 py-6 lg:px-8">
          <div className="mx-auto max-w-[1280px] space-y-4">
            <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center gap-5">
                  <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-violet-100 to-violet-200 text-3xl font-extrabold text-violet-800 ring-8 ring-violet-50">
                    DM
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-[#2b2050]">
                      {displayName} Kebede
                    </h2>
                    <span className="mt-2 inline-flex rounded-md bg-violet-100 px-2 py-1 text-[10px] font-bold text-violet-800">
                      Head (Approver)
                    </span>
                    <p className="mt-3 text-xs text-slate-600">
                      ✉ melese.kebede@bdu.edu.et
                    </p>
                    <p className="mt-2 text-xs text-slate-600">
                      ☎ +251 91 123 4567
                    </p>
                    <p className="mt-2 text-xs text-slate-600">
                      Procurement Department
                    </p>
                    <p className="mt-2 text-[10px] text-slate-500">
                      Employee ID:{" "}
                      <b className="text-violet-700">EMP-HEAD-001</b>
                    </p>
                  </div>
                  <div className="ml-auto grid gap-4 border-l border-slate-100 pl-5 text-[10px] text-slate-600 sm:grid-cols-2">
                    <p>
                      <b className="block text-slate-800">Joined Date</b>January
                      10, 2023
                    </p>
                    <p>
                      <b className="block text-slate-800">Last Login</b>May 11,
                      2025 10:30 AM
                    </p>
                    <p>
                      <b className="block text-slate-800">Account Status</b>
                      <span className="font-bold text-emerald-600">Active</span>
                    </p>
                    <p>
                      <b className="block text-slate-800">Email Verified</b>
                      <span className="font-bold text-emerald-600">
                        Verified
                      </span>
                    </p>
                  </div>
                </div>
              </section>
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-extrabold text-[#2b2050]">
                  Role &amp; Permissions
                </h2>
                <div className="mt-4 space-y-3 text-[10px]">
                  <p>
                    <span className="inline-block w-20 text-slate-500">
                      Role
                    </span>
                    <b className="rounded bg-violet-100 px-2 py-1 text-violet-800">
                      Head (Approver)
                    </b>
                  </p>
                  <p>
                    <span className="inline-block w-20 text-slate-500">
                      Level
                    </span>
                    <b className="rounded bg-amber-100 px-2 py-1 text-amber-800">
                      Approval Level - 2
                    </b>
                  </p>
                  {[
                    "Review & Approve Requests",
                    "View Department Requests",
                    "Generate Approval Reports",
                    "Assign to Property Administrator",
                    "View System Reports",
                  ].map((permission) => (
                    <p key={permission} className="text-slate-700">
                      <span className="mr-2 font-bold text-emerald-600">✓</span>
                      {permission}
                    </p>
                  ))}
                </div>
              </section>
            </div>
            <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
              <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex overflow-x-auto border-b border-slate-100">
                  {[
                    "Personal Information",
                    "Work Information",
                    "Preferences",
                    "Change Password",
                    "Activity Log",
                  ].map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setTab(item)}
                      className={`whitespace-nowrap border-b-2 px-4 py-4 text-[10px] font-bold ${tab === item ? "border-violet-600 text-violet-700" : "border-transparent text-slate-500"}`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                {tab === "Personal Information" ? (
                  <div className="grid gap-4 p-5 sm:grid-cols-2">
                    <label className="text-[10px] font-bold text-slate-600">
                      Full Name *
                      <input
                        defaultValue="Dr. Melese Kebede"
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-xs font-normal"
                      />
                    </label>
                    <label className="text-[10px] font-bold text-slate-600">
                      Username *
                      <input
                        defaultValue="dr.melese"
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-xs font-normal"
                      />
                    </label>
                    <label className="text-[10px] font-bold text-slate-600">
                      Email Address *
                      <input
                        defaultValue="melese.kebede@bdu.edu.et"
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-xs font-normal"
                      />
                    </label>
                    <label className="text-[10px] font-bold text-slate-600">
                      Alternative Email
                      <input
                        defaultValue="melese.kebede@bdu.edu.et"
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-xs font-normal"
                      />
                    </label>
                    <label className="text-[10px] font-bold text-slate-600">
                      Phone Number
                      <input
                        defaultValue="+251 91 123 4567"
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-xs font-normal"
                      />
                    </label>
                    <label className="text-[10px] font-bold text-slate-600">
                      Date of Birth
                      <input
                        defaultValue="March 15, 1985"
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-xs font-normal"
                      />
                    </label>
                    <label className="text-[10px] font-bold text-slate-600">
                      Gender
                      <select
                        defaultValue="Male"
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-xs font-normal"
                      >
                        <option>Male</option>
                        <option>Female</option>
                      </select>
                    </label>
                    <label className="text-[10px] font-bold text-slate-600">
                      Nationality
                      <select
                        defaultValue="Ethiopian"
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 px-3 text-xs font-normal"
                      >
                        <option>Ethiopian</option>
                        <option>Other</option>
                      </select>
                    </label>
                    <div className="sm:col-span-2 flex justify-end">
                      <button
                        type="button"
                        className="rounded-md bg-violet-700 px-4 py-2 text-[10px] font-bold text-white hover:bg-violet-800"
                      >
                        Update Profile
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-5 text-xs text-slate-600">
                    {tab} settings are ready for configuration.
                  </div>
                )}
              </section>
              <div className="space-y-4">
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="text-sm font-extrabold text-[#2b2050]">
                    Activity Summary (This Month)
                  </h2>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {[
                      [
                        "25",
                        "Approved Requests",
                        "bg-emerald-50 text-emerald-700",
                      ],
                      ["7", "Pending Requests", "bg-amber-50 text-amber-700"],
                      ["3", "Rejected Requests", "bg-red-50 text-red-700"],
                      ["12", "Total Actions", "bg-blue-50 text-blue-700"],
                    ].map(([value, label, tone]) => (
                      <div key={label} className={`rounded-lg p-3 ${tone}`}>
                        <p className="text-lg font-extrabold">{value}</p>
                        <p className="mt-1 text-[10px] font-bold">{label}</p>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="mt-4 w-full text-right text-[10px] font-bold text-violet-700"
                  >
                    View Full Activity Log →
                  </button>
                </section>
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="text-sm font-extrabold text-[#2b2050]">
                    Security &amp; Account
                  </h2>
                  <div className="mt-4 space-y-4 text-[10px]">
                    <p className="flex justify-between border-b border-slate-100 pb-3">
                      <span>Last Password Change</span>
                      <b>April 28, 2025</b>
                    </p>
                    <p className="flex justify-between border-b border-slate-100 pb-3">
                      <span>Two-Factor Authentication</span>
                      <b className="text-emerald-600">Enabled</b>
                    </p>
                    <p className="flex justify-between border-b border-slate-100 pb-3">
                      <span>Login Sessions</span>
                      <b>2 Active Sessions</b>
                    </p>
                    <p className="flex justify-between">
                      <span>Account Status</span>
                      <b className="text-emerald-600">Active</b>
                    </p>
                    <button
                      type="button"
                      className="w-full rounded-md border border-red-200 py-2 text-[10px] font-bold text-red-600"
                    >
                      Deactivate Account
                    </button>
                  </div>
                </section>
              </div>
            </div>
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-extrabold text-[#2b2050]">
                Recent Activity
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-[10px]">
                  <thead className="border-b border-slate-100 text-slate-500">
                    <tr>
                      <th className="py-2">Date &amp; Time</th>
                      <th>Action</th>
                      <th>Request ID / Details</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      [
                        "May 11, 2025 09:45 AM",
                        "Approved Request",
                        "REQ-2025-0012 - A4 Paper (ream)",
                        "Approved",
                      ],
                      [
                        "May 11, 2025 09:30 AM",
                        "Reviewed Request",
                        "REQ-2025-0013 - Blue Pen (pcs)",
                        "Under Review",
                      ],
                      [
                        "May 11, 2025 09:15 AM",
                        "Assigned Request",
                        "REQ-2025-0014 - Toner Cartridge",
                        "Assigned",
                      ],
                      [
                        "May 10, 2025 04:20 PM",
                        "Rejected Request",
                        "REQ-2025-0010 - Stapler Pin (box)",
                        "Rejected",
                      ],
                      [
                        "May 10, 2025 03:45 PM",
                        "Comment Added",
                        "REQ-2025-0009 - File Folder (pcs)",
                        "Commented",
                      ],
                    ].map(([date, action, details, activityStatus]) => (
                      <tr key={date} className="border-b border-slate-50">
                        <td className="py-2">{date}</td>
                        <td>{action}</td>
                        <td>{details}</td>
                        <td>
                          <span className="rounded bg-slate-100 px-2 py-1">
                            {activityStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                className="mt-4 w-full text-center text-[10px] font-bold text-violet-700"
              >
                View All Activity →
              </button>
            </section>
          </div>
        </section>
      </main>
    </div>
  );
}

function PendingRequestsView({ pending, onDecision, department: headDepartment }) {
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("All Priorities");
  const [department, setDepartment] = useState("All Departments");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [approvedQuantities, setApprovedQuantities] = useState({});
  const visiblePending = pending.filter((request) => {
    const matchesQuery = request
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase());
    const matchesPriority =
      priority === "All Priorities" || request[5] === priority;
    return (
      matchesQuery &&
      matchesPriority &&
      (department === "All Departments" || department === headDepartment)
    );
  });
  const approve = (requestId, status = "Approved", requestItems = []) => {
    const quantities = requestItems.reduce((result, line) => {
      result[line._id] = Number(approvedQuantities[requestId]?.[line._id] ?? line.requestedQuantity);
      return result;
    }, {});
    onDecision(requestId, status, quantities);
    setSelectedRequest(null);
  };

  return (
    <div className="min-h-[calc(100vh-72px)] bg-[#fbfaff] px-5 py-6 lg:px-8">
      <div className="mx-auto max-w-[1280px] space-y-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-700">
            Approver panel
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#2b2050]">
            Pending Requests
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Review and take action on requests that require your approval.
          </p>
        </div>
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Pending Requests"
            value={pending.length}
            subtitle="Needs Action"
            icon={Clock3}
            tone="text-violet-700"
          />
          <StatCard
            title="Approved This Month"
            value="25"
            subtitle="Requests"
            icon={CheckCircle2}
            tone="text-emerald-700"
          />
          <StatCard
            title="Rejected This Month"
            value="3"
            subtitle="Requests"
            icon={XCircle}
            tone="text-red-600"
          />
          <StatCard
            title="Total Requests"
            value="35"
            subtitle="This Month"
            icon={FileText}
            tone="text-blue-700"
          />
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 lg:grid-cols-[1.5fr_0.75fr_0.85fr_auto]">
            <label className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by request ID, item, or requester..."
                className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
              />
            </label>
            <select
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-violet-500"
            >
              <option>All Priorities</option>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
            <select
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-violet-500"
            >
                    <option>All Departments</option>
                    {DEPARTMENTS.map((departmentOption) => <option key={departmentOption}>{departmentOption}</option>)}
            </select>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setPriority("All Priorities");
                setDepartment("All Departments");
              }}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              <Filter className="h-3.5 w-3.5" />
              Clear Filters
            </button>
          </div>
        </section>
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead className="bg-[#faf9ff] text-[10px] uppercase tracking-wide text-slate-500">
                <tr>
                  {[
                    "Request ID",
                    "Requested By",
                    "Department",
                    "Item(s)",
                    "Qty",
                    "Priority",
                    "Requested Date",
                    "Action",
                  ].map((heading) => (
                    <th key={heading} className="px-3 py-3">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visiblePending.map(
                  ([id, by, item, qty, date, rowPriority, requestItems, requestDepartment]) => (
                    <tr
                      key={id}
                      className="border-t border-slate-100 hover:bg-violet-50/30"
                    >
                      <td className="px-3 py-3 font-bold text-slate-800">
                        {id}
                      </td>
                      <td className="px-3 py-3">{by}</td>
                      <td className="px-3 py-3 text-slate-600">
                        {requestDepartment}
                      </td>
                      <td className="px-3 py-3">{item}</td>
                      <td className="px-3 py-3"><label className="sr-only" htmlFor={`approved-${id}`}>Approved quantity for {id}</label><input id={`approved-${id}`} type="number" min="1" max={qty} value={approvedQuantities[id]?.[requestItems?.[0]?._id] ?? requestItems?.[0]?.requestedQuantity ?? qty} onChange={(event) => setApprovedQuantities((current) => ({ ...current, [id]: { ...(current[id] || {}), [requestItems?.[0]?._id]: event.target.value } }))} className="w-20 rounded border border-slate-200 px-2 py-1 text-xs" /></td>
                      <td className="px-3 py-3">
                        <Priority value={rowPriority} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                        {date} 09:30 AM
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedRequest([
                                id,
                                by,
                                item,
                                qty,
                                date,
                                rowPriority,
                                requestItems,
                                requestDepartment,
                              ])
                            }
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-violet-200 text-violet-700 hover:bg-violet-50"
                            aria-label={`View ${id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                              onClick={() => approve(id, "Approved", requestItems)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            aria-label={`Approve ${id}`}
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                              onClick={() => approve(id, "Rejected")}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                            aria-label={`Reject ${id}`}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Showing {visiblePending.length} of {pending.length} entries
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-700 font-bold text-white">
                1
              </span>
              <button
                type="button"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <span className="ml-3 rounded-lg border border-slate-200 px-3 py-2">
                10 / page
              </span>
            </div>
          </div>
        </section>
        {selectedRequest && (
          <div
            className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/35 p-4"
            role="presentation"
            onClick={() => setSelectedRequest(null)}
          >
            <div
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
              role="dialog"
              aria-modal="true"
              aria-labelledby="request-detail-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-violet-700">
                    Request review
                  </p>
                  <h3
                    id="request-detail-title"
                    className="mt-1 text-lg font-extrabold text-slate-900"
                  >
                    {selectedRequest[0]}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRequest(null)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                  aria-label="Close request details"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-slate-500">Requested by</dt>
                  <dd className="mt-1 font-bold">{selectedRequest[1]}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Department</dt>
                    <dd className="mt-1 font-bold">{selectedRequest[7]}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Material</dt>
                  <dd className="mt-1 font-bold">{selectedRequest[2]}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Quantity</dt>
                  <dd className="mt-1 font-bold">{selectedRequest[3]}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Priority</dt>
                  <dd className="mt-1">
                    <Priority value={selectedRequest[5]} />
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Requested date</dt>
                  <dd className="mt-1 font-bold">{selectedRequest[4]}</dd>
                </div>
              </dl>
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => approve(selectedRequest[0], "Approved", selectedRequest[6])}
                  className="rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Approve request
                </button>
                <button
                  type="button"
                  onClick={() => approve(selectedRequest[0], "Rejected")}
                  className="rounded-lg border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                >
                  Reject request
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

void PendingRequestsView;

void AllRequestsView;
void ApprovedRequestsView;
void RejectedRequestsView;
void ReportsView;
void mapScopedRequestRow;
void ProfileView;
void HeadNotificationsView;

function HeadNotificationsView({
  activeNav,
  onNavigate,
  onLogout,
  displayName,
}) {
  return (
    <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
      <aside className="hidden w-48 shrink-0 flex-col bg-[#281b4d] text-white lg:flex">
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
            <p className="text-[10px] text-purple-100">Management System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-2 py-5">
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[11px] font-semibold ${activeNav === label ? "bg-[#7134c5] text-white shadow-sm" : "text-purple-50 hover:bg-white/10"}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
              {label === "Pending Requests" && (
                <span className="ml-auto rounded-full bg-[#8c4ee0] px-2 py-0.5 text-[10px]">
                  7
                </span>
              )}
              {label === "Notifications" && (
                <span className="ml-auto rounded-full bg-[#8c4ee0] px-2 py-0.5 text-[10px]">
                  12
                </span>
              )}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={onLogout}
          className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold text-white hover:text-purple-200"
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
              <h1 className="text-xl font-extrabold text-[#2b2050]">
                Notifications
              </h1>
              <p className="text-[11px] text-slate-500">
                  Welcome back, {displayName}!
              </p>
            </div>
          </div>
          <div className="hidden items-center gap-2 text-[10px] sm:flex">
            <CalendarDays className="h-4 w-4" />
            <b>May 11, 2025</b>
          </div>
        </header>
        <NotificationsView />
      </main>
    </div>
  );
}

function HeadSidebar({ activeNav, onNavigate, onLogout, department, pendingCount, decisionCount, mobileOpen, onMobileClose }) {
  return (
    <>
      <aside className="head-sidebar head-sidebar-rail hidden w-64 shrink-0 flex-col text-white lg:flex">
        <div className="border-b border-white/25 px-4 py-5">
          <div className="flex items-center gap-3 rounded-2xl border border-white/30 bg-white/15 px-3 py-3 shadow-inner">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white p-1 shadow-lg shadow-blue-950/15">
              <img src={bduLogo} alt="BDU Logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <p className="text-sm font-bold">BDU Smart Store</p>
              <p className="text-[11px] text-blue-50">Head approval workspace</p>
            </div>
          </div>
          <div className="mt-4 rounded-xl border border-white/30 bg-white/15 px-3 py-2.5">
            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-blue-50">Authorized department</p>
            <p className="mt-1 truncate text-xs font-bold">{department || "Department unavailable"}</p>
          </div>
        </div>
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Head dashboard navigation">
          {navItems.map(([label, Icon]) => (
            <button key={label} type="button" onClick={() => onNavigate(label)} className={`group relative flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[11px] font-semibold transition ${activeNav === label ? "bg-white text-[#214c89] shadow-sm" : "text-blue-50 hover:bg-white/15"}`}>
              {activeNav === label && <span className="absolute left-0 h-6 w-1 rounded-r-full bg-blue-700" aria-hidden="true" />}
              <Icon className={`h-4 w-4 shrink-0 ${activeNav === label ? "text-blue-700" : "text-blue-100 group-hover:text-white"}`} />
              <span className="truncate">{label}</span>
              {label === "Pending Requests" && pendingCount > 0 && <span className="ml-auto rounded-full bg-amber-400 px-2 py-0.5 text-[10px] text-[#281b4d]">{pendingCount}</span>}
              {label === "Approved Requests" && decisionCount > 0 && <span className="ml-auto rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] text-[#12351f]">{decisionCount}</span>}
            </button>
          ))}
        </nav>
        <div className="border-t border-white/25 px-3 py-4">
          <p className="px-2 text-[10px] text-blue-50">Accountable approvals</p>
          <button type="button" onClick={onLogout} className="mt-3 flex w-full items-center gap-3 rounded-lg px-2 py-2 text-[11px] font-semibold text-white hover:bg-white/10 hover:text-purple-200">
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-slate-950/35 lg:hidden" onClick={onMobileClose} role="presentation"><aside className="head-sidebar flex h-full w-72 flex-col overflow-hidden p-4 text-white shadow-2xl" onClick={(event) => event.stopPropagation()}><div className="flex shrink-0 items-center justify-between border-b border-white/25 pb-4"><span className="text-sm font-bold">Head navigation</span><button type="button" onClick={onMobileClose} className="rounded-lg px-2 py-1 text-lg text-blue-50 hover:bg-white/15" aria-label="Close navigation">×</button></div><nav className="min-h-0 flex-1 space-y-1 overflow-y-auto py-5" aria-label="Head dashboard navigation">{navItems.map(([label, Icon]) => <button key={label} type="button" onClick={() => { onNavigate(label); onMobileClose(); }} className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[11px] font-semibold ${activeNav === label ? "bg-white text-[#214c89] shadow-sm" : "text-blue-50 hover:bg-white/15"}`}><Icon className="h-4 w-4" /><span>{label}</span>{label === "Pending Requests" && pendingCount > 0 && <span className="ml-auto rounded-full bg-amber-300 px-2 py-0.5 text-[10px] text-amber-950">{pendingCount}</span>}</button>)}</nav></aside></div>}
      <nav className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 lg:hidden" aria-label="Head dashboard navigation">
        {navItems.map(([label, Icon]) => <button key={label} type="button" onClick={() => onNavigate(label)} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-[10px] font-bold ${activeNav === label ? "bg-blue-100 text-blue-800 ring-1 ring-blue-200" : "text-slate-600 hover:bg-slate-100"}`}><Icon className="h-3.5 w-3.5" />{label}{label === "Pending Requests" && pendingCount > 0 && <span className="rounded-full bg-amber-400 px-1.5 text-[9px] text-[#281b4d]">{pendingCount}</span>}</button>)}
      </nav>
    </>
  );
}

function HeadDashboardHome({ user, displayName, pending, decisions, requests, approvedCount, rejectedCount, loading, loadError, onDecision, onNavigate, onLogout, mobileNavOpen, onMobileToggle }) {
  const totalRequests = pending.length + decisions.length;
  const approvalRate = totalRequests ? Math.round((approvedCount / totalRequests) * 100) : 0;
  const visiblePending = pending.slice(0, 5);
  const visibleDecisions = decisions.slice(0, 5);

  return (
    <div className="flex min-h-screen bg-[#f5f7fb] text-slate-900">
      <HeadSidebar activeNav="Dashboard" onNavigate={onNavigate} onLogout={onLogout} department={user?.department} pendingCount={pending.length} decisionCount={decisions.length} mobileOpen={mobileNavOpen} onMobileClose={onMobileToggle} />
      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3"><button type="button" onClick={onMobileToggle} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Open navigation"><Menu className="h-5 w-5" /></button><div className="min-w-0"><p className="hidden text-[10px] font-extrabold uppercase tracking-[0.18em] text-blue-600 sm:block">Approval workspace</p><h1 className="truncate text-lg font-black tracking-tight text-slate-950 sm:text-xl">Good morning, {displayName.split(" ")[0]}</h1><p className="truncate text-xs text-slate-500">Your {user?.department || "department"} queue is ready for review.</p></div></div>
          <div className="flex items-center gap-2 sm:gap-4"><div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 md:flex"><CalendarDays className="h-4 w-4 text-blue-600" />{new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</div><button type="button" onClick={() => onNavigate("Notifications")} className="relative rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700" aria-label="Open notifications"><Bell className="h-4 w-4" />{pending.length > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-amber-500 px-1 text-center text-[9px] font-black text-white">{pending.length}</span>}</button><button type="button" onClick={() => onNavigate("Profile")} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 pr-3 shadow-sm hover:border-blue-200"><div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-blue-700 text-xs font-black text-white">{getStoredHeadProfileAvatar() ? <img src={getStoredHeadProfileAvatar()} alt="Profile" className="h-full w-full object-cover" /> : <span className="text-xs font-black text-white">{displayName.charAt(0)}</span>}</div><span className="hidden text-left sm:block"><span className="block text-xs font-bold text-slate-900">{displayName}</span><span className="block text-[10px] text-slate-500">Head approver</span></span><ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" /></button></div>
        </header>
        <div className="mx-auto max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-10">
          {loading && <div className="flex items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-800" role="status"><span className="h-2 w-2 animate-pulse rounded-full bg-blue-600" />Syncing the live approval queue...</div>}
          {loadError && <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800" role="alert"><span>{loadError}</span><button type="button" onClick={() => window.location.reload()} className="rounded-lg bg-white px-3 py-2 font-bold shadow-sm hover:bg-red-100">Retry connection</button></div>}
          <section className="relative overflow-hidden rounded-[28px] border border-blue-100 bg-gradient-to-br from-white via-blue-50 to-sky-100 px-5 py-6 text-slate-900 shadow-sm shadow-blue-100/70 sm:px-8 sm:py-8"><div className="absolute right-0 top-0 h-full w-1/2 bg-[radial-gradient(circle_at_70%_30%,rgba(59,130,246,0.14),transparent_60%)]" /><div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between"><div className="max-w-2xl"><div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-800"><Bell className="h-3.5 w-3.5" /> Live department overview</div><h2 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">Keep approvals moving.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">Review the requests that need your decision, monitor outcomes, and keep your department aligned with the store workflow.</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => onNavigate("Pending Requests")} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-blue-800"><ClipboardCheck className="h-4 w-4" /> Review queue <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] text-white">{pending.length}</span></button><button type="button" onClick={() => onNavigate("Reports")} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-xs font-extrabold text-blue-800 transition hover:bg-blue-50"><FileSpreadsheet className="h-4 w-4" /> Reports</button></div></div></section>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><MetricTile label="Needs your review" value={pending.length} detail="Pending approvals" icon={Clock3} tone="amber" action={() => onNavigate("Pending Requests")} /><MetricTile label="Approved" value={approvedCount} detail={`${approvalRate}% of all decisions`} icon={CheckCircle2} tone="emerald" action={() => onNavigate("Approved Requests")} /><MetricTile label="Rejected" value={rejectedCount} detail="Recorded decisions" icon={XCircle} tone="rose" action={() => onNavigate("Rejected Requests")} /><MetricTile label="Total requests" value={totalRequests} detail="In your department queue" icon={FileText} tone="blue" action={() => onNavigate("All Requests")} /></section>
          <section className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.75fr)]"><Panel title="Requests waiting for you" eyebrow="Priority queue" actionLabel="View all" onAction={() => onNavigate("Pending Requests")}>{visiblePending.length > 0 ? <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-xs"><thead><tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400">{["Request", "Requester", "Material", "Qty", "Priority", "Action"].map((heading) => <th key={heading} className="px-3 py-3 first:pl-0">{heading}</th>)}</tr></thead><tbody>{visiblePending.map(([id, by, item, qty, date, priority]) => <tr key={id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50"><td className="px-3 py-4 pl-0"><span className="font-black text-slate-800">{id}</span><span className="mt-1 block text-[10px] text-slate-400">{date}</span></td><td className="px-3 py-4 font-semibold text-slate-700">{by}</td><td className="max-w-[180px] truncate px-3 py-4 text-slate-600">{item}</td><td className="px-3 py-4 font-bold text-slate-800">{qty}</td><td className="px-3 py-4"><Priority value={priority} /></td><td className="px-3 py-4"><div className="flex items-center gap-1"><button type="button" onClick={() => onDecision(id, "Approved")} className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50" aria-label={`Approve ${id}`}><Check className="h-4 w-4" /></button><button type="button" onClick={() => onDecision(id, "Rejected")} className="rounded-lg p-2 text-rose-700 hover:bg-rose-50" aria-label={`Reject ${id}`}><X className="h-4 w-4" /></button></div></td></tr>)}</tbody></table></div> : <EmptyState icon={CheckCircle2} title="Queue is clear" message="There are no pending requests in your department." actionLabel="View all requests" onAction={() => onNavigate("All Requests")} />}</Panel><Panel title="Decision health" eyebrow="Current queue"><div className="flex items-center gap-6 py-3"><StatusDonut approved={approvedCount} pending={pending.length} rejected={rejectedCount} /></div><div className="mt-4 border-t border-slate-100 pt-4"><div className="flex items-center justify-between text-xs"><span className="font-semibold text-slate-600">Approval rate</span><span className="font-black text-emerald-700">{approvalRate}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${approvalRate}%` }} /></div></div></Panel></section>
          <section className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.25fr)_minmax(240px,0.65fr)]"><Panel title="Five-week pulse" eyebrow="Request trend"><TrendChart requests={requests} /></Panel><Panel title="Recent decisions" eyebrow="Latest activity" actionLabel="See all" onAction={() => onNavigate("All Requests")}>{visibleDecisions.length > 0 ? <div className="space-y-1">{visibleDecisions.map(([id, decision, item, date]) => <div key={id} className="flex items-center justify-between gap-3 rounded-xl px-2 py-3 hover:bg-slate-50"><div className="min-w-0"><p className="truncate text-xs font-black text-slate-800">{id}</p><p className="mt-1 truncate text-[10px] text-slate-500">{item} · {date}</p></div><Decision value={decision} /></div>)}</div> : <EmptyState icon={FileText} title="No decisions yet" message="Completed approvals and rejections will appear here." />}</Panel><Panel title="Next step" eyebrow="Quick action"><div className="space-y-2"><QuickAction icon={ClipboardCheck} label="Review pending" count={pending.length} onClick={() => onNavigate("Pending Requests")} tone="amber" /><QuickAction icon={FileSpreadsheet} label="Open reports" onClick={() => onNavigate("Reports")} tone="blue" /><QuickAction icon={UserRound} label="View profile" onClick={() => onNavigate("Profile")} tone="slate" /></div></Panel></section>
          <SmartCopilotPanel currentUser={{ ...user, role: "Head" }} telemetryMetrics={{ pending: pending.length, approved: approvedCount, rejected: rejectedCount }} realtimeEventCount={decisions.length} onAction={() => onNavigate("Pending Requests")} /><HeadSharedFooter department={user?.department} />
        </div>
      </main>
    </div>
  );
}

function MetricTile({ label, value, detail, icon: Icon, tone, action }) {
  const tones = { amber: "bg-amber-50 text-amber-700 ring-amber-100", emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100", rose: "bg-rose-50 text-rose-700 ring-rose-100", blue: "bg-blue-50 text-blue-700 ring-blue-100" };
  return <button type="button" onClick={action} className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold text-slate-500">{label}</p><p className="mt-3 text-3xl font-black tracking-tight text-slate-950">{value}</p><p className="mt-1 text-[11px] text-slate-500">{detail}</p></div><span className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}><Icon className="h-5 w-5" /></span></div><span className="mt-4 block text-[10px] font-extrabold text-slate-400 transition group-hover:text-blue-600">Open details <ChevronRight className="ml-1 inline h-3 w-3" /></span></button>;
}

function Panel({ title, eyebrow, actionLabel, onAction, children }) {
  return <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-start justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-blue-600">{eyebrow}</p><h2 className="mt-1 text-base font-black tracking-tight text-slate-900">{title}</h2></div>{actionLabel && <button type="button" onClick={onAction} className="shrink-0 text-[11px] font-extrabold text-blue-700 hover:text-blue-900">{actionLabel} <ChevronRight className="ml-0.5 inline h-3.5 w-3.5" /></button>}</div>{children}</section>;
}

function EmptyState({ icon: Icon, title, message, actionLabel, onAction }) {
  return <div className="flex min-h-40 flex-col items-center justify-center py-6 text-center"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400"><Icon className="h-5 w-5" /></span><p className="mt-3 text-sm font-black text-slate-800">{title}</p><p className="mt-1 max-w-xs text-xs text-slate-500">{message}</p>{actionLabel && <button type="button" onClick={onAction} className="mt-4 rounded-lg bg-slate-900 px-3 py-2 text-[11px] font-bold text-white hover:bg-blue-700">{actionLabel}</button>}</div>;
}

function QuickAction({ icon: Icon, label, count, onClick, tone }) {
  const tones = { amber: "bg-amber-50 text-amber-800 hover:bg-amber-100", blue: "bg-blue-50 text-blue-800 hover:bg-blue-100", slate: "bg-slate-50 text-slate-700 hover:bg-slate-100" };
  return <button type="button" onClick={onClick} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-extrabold transition ${tones[tone]}`}><Icon className="h-4 w-4" />{label}{count !== undefined && <span className="ml-auto rounded-md bg-white/80 px-1.5 py-0.5 text-[10px]">{count}</span>}<ChevronRight className="ml-auto h-3.5 w-3.5" /></button>;
}

export default function HeadDashboard() {
  const { user, logout, login } = useAuth();
  const navigate = useNavigate();
  const [activeNav, setActiveNavState] = useState("Dashboard");
  const setActiveNav = (nextNav) => {
    setActiveNavState(nextNav);
  };
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [pending, setPending] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const displayName = user?.name || "Dr. Melese";

  useEffect(() => {
    let isCurrent = true;
    const loadRequests = async () => {
      if (!user) return;
      setLoading(true);
      setLoadError("");
      try {
        const response = await getHeadRequests();
        if (!isCurrent) return;
        const requests = response.data?.data || [];
        setRequests(requests);
        setPending(requests.filter((request) => request.status === REQUEST_STATUS.PENDING_HEAD_APPROVAL).map(mapRequestForDashboard));
        setDecisions(requests.filter((request) => request.status !== REQUEST_STATUS.PENDING_HEAD_APPROVAL).map(mapDecisionForDashboard));
      } catch (error) {
        if (isCurrent) setLoadError(error.response?.data?.message || "Live approval data is unavailable.");
      } finally {
        if (isCurrent) setLoading(false);
      }
    };
    loadRequests();
    return () => {
      isCurrent = false;
    };
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };
  const handleDecision = async (requestId, status = "Approved", approvedQuantities = {}) => {
    try {
      const response = await decideRequest(requestId, status, undefined, approvedQuantities);
      const updatedRequest = response.data?.data;
      setPending((items) => items.filter(([id]) => id !== requestId));
      if (updatedRequest) setRequests((items) => items.map((request) => request._id === requestId ? updatedRequest : request));
      if (updatedRequest) setDecisions((items) => [mapDecisionForDashboard(updatedRequest), ...items].slice(0, 5));
      return true;
    } catch (error) {
      setLoadError(error.response?.data?.message || "The decision could not be saved.");
      return false;
    }
  };
  const approvedCount = decisions.filter((decision) => decision[1] === "Approved").length;
  const rejectedCount = decisions.filter((decision) => decision[1] === "Rejected").length;

  if (activeNav === "All Requests") {
    return (
      <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
        <HeadSidebar activeNav={activeNav} onNavigate={setActiveNav} onLogout={handleLogout} department={user?.department} pendingCount={pending.length} decisionCount={decisions.length} />
        <main className="min-w-0 flex-1"><header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div><h1 className="text-xl font-extrabold text-[#2b2050]">All Requests</h1><p className="text-[11px] text-slate-500">Department request history and approval outcomes</p></div><div className="flex items-center gap-4"><span className="text-[10px] font-bold text-slate-500">{new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span><button type="button" onClick={() => setActiveNav("Notifications")} className="relative rounded-lg p-1.5 hover:bg-slate-100" aria-label="Open notifications"><Bell className="h-5 w-5" />{pending.length > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-amber-500 px-1 text-center text-[9px] font-black text-white">{pending.length}</span>}</button><div className="flex items-center gap-2 border-l border-slate-200 pl-4">{getStoredHeadProfileAvatar() ? <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-violet-100 ring-1 ring-violet-200"><img src={getStoredHeadProfileAvatar()} alt="Profile" className="h-full w-full object-cover" /></div> : <CircleUserRound className="h-8 w-8 text-violet-700" />}<div className="hidden text-left text-[10px] sm:block"><b>{displayName}</b><p className="text-slate-500">Head · {user?.department || "Department unavailable"}</p></div></div></div></header><HeadAllRequestsWorkspace requests={requests} department={user?.department} /><HeadSharedFooter department={user?.department} /></main>
      </div>
    );
  }

  if (activeNav === "Approved Requests") {
    return (
      <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
        <HeadSidebar activeNav={activeNav} onNavigate={setActiveNav} onLogout={handleLogout} department={user?.department} pendingCount={pending.length} decisionCount={decisions.length} />
        <main className="min-w-0 flex-1"><header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div><h1 className="text-xl font-extrabold text-[#2b2050]">Approved Requests</h1><p className="text-[11px] text-slate-500">Approved records for {user?.department || "your department"}</p></div><div className="flex items-center gap-4"><span className="text-[10px] font-bold text-slate-500">{new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span><button type="button" onClick={() => setActiveNav("Notifications")} className="relative rounded-lg p-1.5 hover:bg-slate-100" aria-label="Open notifications"><Bell className="h-5 w-5" />{pending.length > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-amber-500 px-1 text-center text-[9px] font-black text-white">{pending.length}</span>}</button><div className="flex items-center gap-2 border-l border-slate-200 pl-4">{getStoredHeadProfileAvatar() ? <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-violet-100 ring-1 ring-violet-200"><img src={getStoredHeadProfileAvatar()} alt="Profile" className="h-full w-full object-cover" /></div> : <CircleUserRound className="h-8 w-8 text-violet-700" />}<div className="hidden text-left text-[10px] sm:block"><b>{displayName}</b><p className="text-slate-500">Head · {user?.department || "Department unavailable"}</p></div></div></div></header><HeadApprovedRequestsWorkspace requests={requests} department={user?.department} /><HeadSharedFooter department={user?.department} /></main>
      </div>
    );
  }

  if (activeNav === "Rejected Requests") {
    return (
      <div className="flex min-h-screen bg-[#fffafa] text-slate-800">
        <HeadSidebar activeNav={activeNav} onNavigate={setActiveNav} onLogout={handleLogout} department={user?.department} pendingCount={pending.length} decisionCount={decisions.length} />
        <main className="min-w-0 flex-1"><header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div><h1 className="text-xl font-extrabold text-[#4b1724]">Rejected Requests</h1><p className="text-[11px] text-slate-500">Recorded Head decisions for {user?.department || "your department"}</p></div><div className="flex items-center gap-4"><span className="text-[10px] font-bold text-slate-500">{new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span><button type="button" onClick={() => setActiveNav("Notifications")} className="relative rounded-lg p-1.5 hover:bg-slate-100" aria-label="Open notifications"><Bell className="h-5 w-5" />{pending.length > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-amber-500 px-1 text-center text-[9px] font-black text-white">{pending.length}</span>}</button><div className="flex items-center gap-2 border-l border-slate-200 pl-4">{getStoredHeadProfileAvatar() ? <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-violet-100 ring-1 ring-violet-200"><img src={getStoredHeadProfileAvatar()} alt="Profile" className="h-full w-full object-cover" /></div> : <CircleUserRound className="h-8 w-8 text-violet-700" />}<div className="hidden text-left text-[10px] sm:block"><b>{displayName}</b><p className="text-slate-500">Head · {user?.department || "Department unavailable"}</p></div></div></div></header><HeadRejectedRequestsWorkspace requests={requests} department={user?.department} /><HeadSharedFooter department={user?.department} /></main>
      </div>
    );
  }

  if (activeNav === "Reports") {
    return (
      <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
        <HeadSidebar activeNav={activeNav} onNavigate={setActiveNav} onLogout={handleLogout} department={user?.department} pendingCount={pending.length} decisionCount={decisions.length} />
        <main className="min-w-0 flex-1"><header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div><h1 className="text-xl font-extrabold text-[#2b2050]">Department Reports</h1><p className="text-[11px] text-slate-500">Live approval and material reporting for {user?.department || "your department"}</p></div><div className="flex items-center gap-4"><span className="text-[10px] font-bold text-slate-500">{new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span><button type="button" onClick={() => setActiveNav("Notifications")} className="relative rounded-lg p-1.5 hover:bg-slate-100" aria-label="Open notifications"><Bell className="h-5 w-5" />{pending.length > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-amber-500 px-1 text-center text-[9px] font-black text-white">{pending.length}</span>}</button><div className="flex items-center gap-2 border-l border-slate-200 pl-4">{getStoredHeadProfileAvatar() ? <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-violet-100 ring-1 ring-violet-200"><img src={getStoredHeadProfileAvatar()} alt="Profile" className="h-full w-full object-cover" /></div> : <CircleUserRound className="h-8 w-8 text-violet-700" />}<div className="hidden text-left text-[10px] sm:block"><b>{displayName}</b><p className="text-slate-500">Head · {user?.department || "Department unavailable"}</p></div></div></div></header><HeadReportsWorkspace requests={requests} department={user?.department} /><HeadSharedFooter department={user?.department} /></main>
      </div>
    );
  }

  if (activeNav === "Stock Edit Approvals") {
    return (
      <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
        <HeadSidebar activeNav={activeNav} onNavigate={setActiveNav} onLogout={handleLogout} department={user?.department} pendingCount={pending.length} decisionCount={decisions.length} mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />
        <main className="min-w-0 flex-1">
          <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div className="flex items-center gap-3"><button type="button" onClick={() => setMobileNavOpen((value) => !value)} className="rounded-lg p-1.5 hover:bg-slate-100 lg:hidden" aria-label="Open navigation"><Menu className="h-5 w-5" /></button><div><h1 className="text-xl font-extrabold text-[#2b2050]">Stock Edit Approvals</h1><p className="text-[11px] text-slate-500">Review inventory change requests for {user?.department || 'your department'}</p></div></div></header>
          <InventoryAdjustmentWorkflow embedded />
          <HeadSharedFooter department={user?.department} />
        </main>
      </div>
    );
  }

  if (activeNav === "Loss Reports") {
    return (
      <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
        <HeadSidebar activeNav={activeNav} onNavigate={setActiveNav} onLogout={handleLogout} department={user?.department} pendingCount={pending.length} decisionCount={decisions.length} mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />
        <main className="min-w-0 flex-1">
          <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8">
            <div className="flex items-center gap-3"><button type="button" onClick={() => setMobileNavOpen((value) => !value)} className="rounded-lg p-1.5 hover:bg-slate-100 lg:hidden" aria-label="Open navigation"><Menu className="h-5 w-5" /></button><div><h1 className="text-xl font-extrabold text-[#2b2050]">Loss Reports</h1><p className="text-[11px] text-slate-500">Department loss investigations and review status</p></div></div>
            <span className="text-[10px] font-bold text-slate-500">{user?.department || "Department unavailable"}</span>
          </header>
          <MaterialLossReportsPage embedded />
          <HeadSharedFooter department={user?.department} />
        </main>
      </div>
    );
  }

  if (activeNav === "Profile") {
    return (
      <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
        <HeadSidebar activeNav={activeNav} onNavigate={setActiveNav} onLogout={handleLogout} department={user?.department} pendingCount={pending.length} decisionCount={decisions.length} />
        <main className="min-w-0 flex-1"><header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div><h1 className="text-xl font-extrabold text-[#2b2050]">Head Profile</h1><p className="text-[11px] text-slate-500">Identity, approval scope, and account preferences</p></div><div className="flex items-center gap-4"><span className="text-[10px] font-bold text-slate-500">{new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span><button type="button" onClick={() => setActiveNav("Notifications")} className="relative rounded-lg p-1.5 hover:bg-slate-100" aria-label="Open notifications"><Bell className="h-5 w-5" />{pending.length > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-amber-500 px-1 text-center text-[9px] font-black text-white">{pending.length}</span>}</button><div className="flex items-center gap-2 border-l border-slate-200 pl-4">{getStoredHeadProfileAvatar() ? <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-violet-100 ring-1 ring-violet-200"><img src={getStoredHeadProfileAvatar()} alt="Profile" className="h-full w-full object-cover" /></div> : <CircleUserRound className="h-8 w-8 text-violet-700" />}<div className="hidden text-left text-[10px] sm:block"><b>{displayName}</b><p className="text-slate-500">Head · {user?.department || "Department unavailable"}</p></div></div></div></header><HeadProfileImageSettingsWorkspace user={user} department={user?.department} onUserRefresh={login} /><HeadSharedFooter department={user?.department} /></main>
      </div>
    );
  }

  if (activeNav === "Notifications") {
    return (
      <div className="flex min-h-screen bg-[#f7faff] text-slate-800">
        <HeadSidebar activeNav={activeNav} onNavigate={setActiveNav} onLogout={handleLogout} department={user?.department} pendingCount={pending.length} decisionCount={decisions.length} />
        <main className="min-w-0 flex-1"><header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8"><div><h1 className="text-xl font-extrabold text-[#2b2050]">Notifications</h1><p className="text-[11px] text-slate-500">Automatic approval workflow events</p></div><div className="flex items-center gap-4"><span className="text-[10px] font-bold text-slate-500">{new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span><button type="button" onClick={() => setActiveNav("Notifications")} className="relative rounded-lg p-1.5 hover:bg-slate-100" aria-label="Open notifications"><Bell className="h-5 w-5" />{pending.length > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-amber-500 px-1 text-center text-[9px] font-black text-white">{pending.length}</span>}</button><div className="flex items-center gap-2 border-l border-slate-200 pl-4">{getStoredHeadProfileAvatar() ? <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-violet-100 ring-1 ring-violet-200"><img src={getStoredHeadProfileAvatar()} alt="Profile" className="h-full w-full object-cover" /></div> : <CircleUserRound className="h-8 w-8 text-violet-700" />}<div className="hidden text-left text-[10px] sm:block"><b>{displayName}</b><p className="text-slate-500">Head · {user?.department || "Department unavailable"}</p></div></div></div></header><HeadNotificationsWorkspace requests={requests} department={user?.department} /><HeadSharedFooter department={user?.department} /></main>
      </div>
    );
  }

  if (activeNav === "Pending Requests") {
    return (
      <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
        <aside className="hidden w-48 shrink-0 flex-col bg-[#281b4d] text-white lg:flex">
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
              <p className="text-[10px] text-purple-100">Management System</p>
            </div>
          </div>
          <nav className="flex-1 space-y-1 px-2 py-5">
            {navItems.map(([label, Icon]) => (
              <button
                key={label}
                type="button"
                onClick={() => setActiveNav(label)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[11px] font-semibold ${activeNav === label ? "bg-[#7134c5] text-white shadow-sm" : "text-purple-50 hover:bg-white/10"}`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
                {label === "Pending Requests" && (
                  <span className="ml-auto rounded-full bg-[#8c4ee0] px-2 py-0.5 text-[10px]">
                    {pending.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <button
            type="button"
            onClick={handleLogout}
            className="mx-3 mb-5 flex items-center gap-3 border-t border-white/15 px-2 pt-5 text-[11px] font-semibold text-white hover:text-purple-200"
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
                <h1 className="text-xl font-extrabold text-[#2b2050]">
                  Pending Requests
                </h1>
                <p className="text-[11px] text-slate-500">
                  Welcome back, {displayName}!
                </p>
              </div>
            </div>
            <div className="flex items-center gap-5">
              <div className="hidden items-center gap-2 text-[10px] sm:flex">
                <CalendarDays className="h-4 w-4" />
                <b>May 11, 2025</b>
                <span className="text-slate-400">Sunday</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveNav("Notifications")}
                className="relative rounded-lg p-1.5 hover:bg-slate-100"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {pending.length > 0 && (
                  <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-amber-500 px-1 text-center text-[9px] font-black text-white">
                    {pending.length}
                  </span>
                )}
              </button>
              <div className="flex items-center gap-2 border-l border-slate-200 pl-4">
                {getStoredHeadProfileAvatar() ? (
                  <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-violet-100 ring-1 ring-violet-200">
                    <img src={getStoredHeadProfileAvatar()} alt="Profile" className="h-full w-full object-cover" />
                  </div>
                ) : (
                  <CircleUserRound className="h-8 w-8 text-violet-700" />
                )}
                <div className="hidden text-left text-[10px] sm:block">
                  <b>{displayName}</b>
                  <p className="text-slate-500">Head · {user?.department || "Department unavailable"}</p>
                </div>
              </div>
            </div>
          </header>
          <HeadPendingRequestsWorkspace requests={requests} onDecision={handleDecision} department={user?.department} loading={loading} error={loadError} />
          <HeadSharedFooter department={user?.department} />
        </main>
      </div>
    );
  }

  if (activeNav === "Dashboard") {
    return <HeadDashboardHome user={user} displayName={displayName} pending={pending} decisions={decisions} requests={requests} approvedCount={approvedCount} rejectedCount={rejectedCount} loading={loading} loadError={loadError} onDecision={handleDecision} onNavigate={setActiveNav} onLogout={handleLogout} mobileNavOpen={mobileNavOpen} onMobileToggle={() => setMobileNavOpen((value) => !value)} />;
  }

  return (
    <div className="flex min-h-screen bg-[#fbfaff] text-slate-800">
      <HeadSidebar activeNav={activeNav} onNavigate={setActiveNav} onLogout={handleLogout} department={user?.department} pendingCount={pending.length} decisionCount={decisions.length} mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />
      <main className="min-w-0 flex-1">
        <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8">
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => setMobileNavOpen((value) => !value)} className="rounded-lg p-1.5 hover:bg-slate-100 lg:hidden" aria-label="Open navigation"><Menu className="h-5 w-5" /></button>
            <Menu className="hidden h-5 w-5 lg:block" aria-hidden="true" />
            <div>
              <h1 className="text-xl font-extrabold text-[#2b2050]">
                {activeNav === "Dashboard"
                  ? "Head (Approver) Dashboard"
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
              <b>{new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</b>
            </div>
            <div className="relative">
              <button
                type="button"
                  onClick={() => { setNotificationsOpen((value) => !value); setActiveNav("Notifications"); }}
                className="relative rounded-lg p-1.5 hover:bg-slate-100"
                aria-label="Open notifications"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute -right-1 -top-1 rounded-full bg-purple-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                  {pending.length}
                </span>
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 top-10 z-20 w-60 rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-xl">
                  <b>Notifications</b>
                  <p className="mt-2 rounded-lg bg-purple-50 p-2">
                    {pending.length} requests need your review.
                  </p>
                </div>
              )}
            </div>
            <div className="relative border-l border-slate-200 pl-4">
              <button
                type="button"
                onClick={() => setProfileOpen((value) => !value)}
                className="flex items-center gap-2 rounded-lg p-1 hover:bg-slate-100"
              >
                {getStoredHeadProfileAvatar() ? (
                  <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-purple-100 ring-1 ring-purple-200">
                    <img src={getStoredHeadProfileAvatar()} alt="Profile" className="h-full w-full object-cover" />
                  </div>
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100">
                    <CircleUserRound className="h-5 w-5 text-purple-700" />
                  </div>
                )}
                <div className="hidden text-left text-[10px] sm:block">
                  <b>{displayName}</b>
                  <p className="text-slate-500">Head (Approver) · <span className="font-bold text-emerald-600">Active</span></p>
                </div>
                <ChevronDown className="h-3 w-3" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-12 z-20 w-44 rounded-xl border border-slate-200 bg-white p-2 text-xs shadow-xl">
                  <button
                    type="button"
                    onClick={() => setActiveNav("Profile")}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-slate-50"
                  >
                    View profile
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="mx-auto max-w-[1180px] space-y-4 p-5 lg:p-7">
          {loading && <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-700">Connecting to the live approval queue...</div>}
          {loadError && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"><span>{loadError}</span><button type="button" onClick={() => window.location.reload()} className="rounded-lg bg-white px-3 py-2 text-[11px] font-bold text-red-700 shadow-sm hover:bg-red-100">Retry connection</button></div>}

          <section className="overflow-hidden rounded-[30px] border border-violet-200 bg-gradient-to-r from-[#2b2050] via-[#381d6a] to-[#1a5fb7] p-6 text-white shadow-xl shadow-violet-200/60">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-200">Approver command center · {user?.department || "Unassigned"}</p>
                <h2 className="mt-3 text-3xl font-black tracking-tight text-white">Welcome back, {displayName}</h2>
                <p className="mt-2 max-w-xl text-sm text-violet-100">
                  Review approvals, reduce delays, and keep materials moving with clear accountability across the store workflow.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveNav("Pending Requests")}
                  className="rounded-full bg-white px-4 py-2 text-[11px] font-bold text-violet-700 shadow-md transition hover:bg-violet-50"
                >
                  Review queue
                </button>
                <button
                  type="button"
                  onClick={() => setActiveNav("Reports")}
                  className="rounded-full border border-white/30 bg-white/10 px-4 py-2 text-[11px] font-bold text-white transition hover:bg-white/15"
                >
                  View reports
                </button>
              </div>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Pending Requests"
              value={pending.length}
              subtitle="Needs Action"
              icon={Clock3}
              tone="text-purple-600"
            />
            <StatCard
              title="Approved This Month"
              value={approvedCount}
              subtitle="Requests"
              icon={CheckCircle2}
              tone="text-emerald-600"
            />
            <StatCard
              title="Rejected This Month"
              value={rejectedCount}
              subtitle="Requests"
              icon={XCircle}
              tone="text-red-600"
            />
            <StatCard
              title="Total Requests"
              value={pending.length + decisions.length}
              subtitle="This Month"
              icon={FileText}
              tone="text-blue-600"
            />
          </section>
          <section className="grid gap-4 lg:grid-cols-[1.45fr_0.85fr]">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold">Pending Requests</h2>
                <button
                  type="button"
                  onClick={() => setActiveNav("Pending Requests")}
                  className="text-[10px] font-bold text-purple-700"
                >
                  View All →
                </button>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-[10px]">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      {[
                        "Request ID",
                        "Requested By",
                        "Item",
                        "Qty",
                        "Date",
                        "Priority",
                        "Action",
                      ].map((heading) => (
                        <th key={heading} className="px-2 py-2">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pending.map(([id, by, item, qty, date, priority]) => (
                      <tr
                        key={id}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-2 py-2.5 font-semibold">{id}</td>
                        <td className="px-2 py-2.5">{by}</td>
                        <td className="px-2 py-2.5">{item}</td>
                        <td className="px-2 py-2.5">{qty}</td>
                        <td className="px-2 py-2.5 whitespace-nowrap">
                          {date}
                        </td>
                        <td className="px-2 py-2.5">
                          <Priority value={priority} />
                        </td>
                        <td className="flex gap-2 px-2 py-2.5">
                          <button
                            type="button"
                            onClick={() => handleDecision(id, "Approved")}
                            className="text-emerald-600"
                            aria-label={`Approve ${id}`}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecision(id, "Rejected")}
                            className="text-red-600"
                            aria-label={`Reject ${id}`}
                          >
                            <X className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            className="text-blue-600"
                            aria-label={`View ${id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-xs font-extrabold">
                Requests by Status (This Month)
              </h2>
              <div className="mt-6">
                <StatusDonut approved={approvedCount} pending={pending.length} rejected={rejectedCount} />
              </div>
            </div>
          </section>
          <section className="grid gap-4 lg:grid-cols-[0.95fr_1.25fr_0.75fr]">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-xs font-extrabold">
                Requests Trend (This Month)
              </h2>
              <div className="mt-4">
                <TrendChart requests={requests} />
              </div>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold">Recent Decisions</h2>
                <button
                  type="button"
                  className="text-[10px] font-bold text-purple-700"
                >
                  View All →
                </button>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[390px] text-left text-[10px]">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      {["Request ID", "Decision", "Item", "Decision Date"].map(
                        (heading) => (
                          <th key={heading} className="px-2 py-2">
                            {heading}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {decisions.map(([id, decision, item, date]) => (
                      <tr
                        key={id}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-2 py-2.5 font-semibold">{id}</td>
                        <td className="px-2 py-2.5">
                          <Decision value={decision} />
                        </td>
                        <td className="px-2 py-2.5">{item}</td>
                        <td className="px-2 py-2.5 whitespace-nowrap">
                          {date}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-xs font-extrabold">Quick Actions</h2>
              <div className="mt-4 space-y-3">
                <button
                  type="button"
                  onClick={() => setActiveNav("Pending Requests")}
                  className="flex w-full items-center gap-2 rounded-lg bg-purple-50 px-3 py-3 text-left text-[11px] font-bold text-purple-700 hover:bg-purple-100"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  View Pending Requests <span className="ml-auto">›</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveNav("All Requests")}
                  className="flex w-full items-center gap-2 rounded-lg bg-emerald-50 px-3 py-3 text-left text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                >
                  <FileText className="h-4 w-4" />
                  View All Requests <span className="ml-auto">›</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveNav("Reports")}
                  className="flex w-full items-center gap-2 rounded-lg bg-blue-50 px-3 py-3 text-left text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Approval Report <span className="ml-auto">›</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveNav("Reports")}
                  className="flex w-full items-center gap-2 rounded-lg bg-amber-50 px-3 py-3 text-left text-[11px] font-bold text-amber-700 hover:bg-amber-100"
                >
                  <Package className="h-4 w-4" />
                  Export Requests <span className="ml-auto">›</span>
                </button>
              </div>
            </div>
          </section>
          <SmartCopilotPanel
            currentUser={{ ...user, role: "Head" }}
            telemetryMetrics={{ pending: pending.length, approved: approvedCount, rejected: rejectedCount }}
            realtimeEventCount={decisions.length}
            onAction={() => setActiveNav("Pending Requests")}
          />
            <HeadSharedFooter department={user?.department} />
        </div>
      </main>
    </div>
  );
}
