import { 
  LayoutDashboard, PlusCircle, Clock, CheckSquare, Layers, 
  UserCheck, ClipboardList, Boxes, PackagePlus, AlertTriangle, 
  Users, ShieldAlert, History, FileSpreadsheet, Settings, Building2,
  Sparkles, Cpu, Activity, Zap
} from 'lucide-react';

export const SMART_ROLE_SIDEBAR_NAV = {
  Requester: {
    roleTitle: "Requester Portal",
    badgeColor: "bg-emerald-950 text-emerald-300 border border-emerald-800",
    smartTag: "AI Form Assistant Active",
    menuGroups: [
      {
        groupLabel: "Smart Requisitions",
        items: [
          { label: "Requests Overview", tabId: "Dashboard", icon: LayoutDashboard },
          { label: "New Requisition", tabId: "New Request", icon: PlusCircle, highlight: true, smartChip: "AI Validation" },
          { label: "Pending Approvals", tabId: "Pending Requests", icon: Clock, showCount: true, countKey: "pending" },
          { label: "Approved & Ready", tabId: "Approved Requests", icon: CheckSquare, showCount: true, countKey: "approved" },
        ],
      },
      {
        groupLabel: "Intelligence & History",
        items: [
          { label: "Audit & Request Logs", tabId: "Request History", icon: History },
        ],
      },
    ],
  },

  "Head (Approver)": {
    roleTitle: "Department Approver",
    badgeColor: "bg-amber-950 text-amber-300 border border-amber-800",
    smartTag: "Gemini Anomaly Detection On",
    menuGroups: [
      {
        groupLabel: "Smart Approvals",
        items: [
          { label: "Approval Workspace", tabId: "Dashboard", icon: LayoutDashboard },
          { label: "Pending Endorsements", tabId: "Pending Endorsements", icon: Clock, showCount: true, countKey: "pendingApproval", alert: true },
          { label: "Department Logs", tabId: "Department History", icon: History },
        ],
      },
      {
        groupLabel: "Smart Analytics",
        items: [
          { label: "Usage Anomaly Radar", tabId: "Budget Audit", icon: FileSpreadsheet, smartChip: "AI Anomaly" },
        ],
      },
    ],
  },

  "Property Administrator": {
    roleTitle: "Property Admin Office",
    badgeColor: "bg-blue-950 text-blue-300 border border-blue-800",
    smartTag: "Smart Load Balancing Active",
    menuGroups: [
      {
        groupLabel: "Clerk Allocation",
        items: [
          { label: "Assignment Center", tabId: "Dashboard", icon: LayoutDashboard },
          { label: "Approved Requisitions", tabId: "Approved Queue", icon: Layers, showCount: true, countKey: "unassigned" },
          { label: "Clerk Workload AI", tabId: "Clerk Workload", icon: UserCheck, smartChip: "Auto-Balance" },
        ],
      },
      {
        groupLabel: "Asset Registry",
        items: [
          { label: "Valuation & Audit", tabId: "Valuation", icon: Boxes },
          { label: "Fixed Asset Registry", tabId: "Asset Registry", icon: Building2 },
        ],
      },
    ],
  },

  Clerk: {
    roleTitle: "Store Clerk Station",
    badgeColor: "bg-purple-950 text-purple-300 border border-purple-800",
    smartTag: "Shelf Bin Locator Active",
    menuGroups: [
      {
        groupLabel: "Floor Picking & Route",
        items: [
          { label: "Preparation Center", tabId: "Dashboard", icon: LayoutDashboard },
          { label: "Assigned Orders", tabId: "Picking Tasks", icon: ClipboardList, showCount: true, countKey: "clerkAssigned" },
          { label: "Smart Shelf Navigator", tabId: "Shelf Map", icon: Boxes, smartChip: "Optimal Route" },
        ],
      },
    ],
  },

  Storekeeper: {
    roleTitle: "Main Store Dispatch",
    badgeColor: "bg-teal-950 text-teal-300 border border-teal-800",
    smartTag: "Atomic Stock Deductions On",
    menuGroups: [
      {
        groupLabel: "Dispatch & Inventory",
        items: [
          { label: "Dispatch Hub", tabId: "Dashboard", icon: LayoutDashboard },
          { label: "Ready for Issuance", tabId: "Ready Issue", icon: CheckSquare, showCount: true, countKey: "readyToIssue" },
          { label: "Stock Inflow & Entry", tabId: "Stock Entry", icon: PackagePlus },
          { label: "Low Stock Diagnostic", tabId: "Reorder Alerts", icon: AlertTriangle, showCount: true, countKey: "lowStockCount", alert: true },
        ],
      },
      {
        groupLabel: "Transactional Logs",
        items: [
          { label: "Issue Voucher Archive", tabId: "Voucher Logs", icon: FileSpreadsheet },
        ],
      },
    ],
  },

  Admin: {
    roleTitle: "System Admin Control",
    badgeColor: "bg-rose-950 text-rose-300 border border-rose-800",
    smartTag: "RBAC & Telemetry Live",
    menuGroups: [
      {
        groupLabel: "Governance & RBAC",
        items: [
          { label: "System Admin Hub", tabId: "Dashboard", icon: LayoutDashboard },
          { label: "User Provisioning", tabId: "User Management", icon: Users },
          { label: "RBAC Security Rules", tabId: "RBAC Settings", icon: ShieldAlert, smartChip: "JWT Active" },
        ],
      },
      {
        groupLabel: "Diagnostics",
        items: [
          { label: "System Audit Logs", tabId: "Audit Logs", icon: History },
          { label: "System Preferences", tabId: "Settings", icon: Settings },
        ],
      },
    ],
  },
};