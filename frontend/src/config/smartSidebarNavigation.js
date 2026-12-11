import {
  AlertTriangle,
  CheckSquare,
  Clock,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  PackagePlus,
  PlusCircle,
} from 'lucide-react';

export const normalizeRoleKey = (role) => {
  const normalizedRole = String(role || '').toLowerCase().trim();
  const roleAliases = {
    admin: 'Admin',
    requester: 'Requester',
    head: 'Head (Approver)',
    'head (approver)': 'Head (Approver)',
    property_admin: 'Property Administrator',
    'property administrator': 'Property Administrator',
    clerk: 'Clerk',
    storekeeper: 'Storekeeper',
    'store keeper': 'Storekeeper',
  };

  return roleAliases[normalizedRole] || 'Requester';
};

export const SMART_ROLE_SIDEBAR_NAV = {
  Requester: {
    roleTitle: 'Requester Portal',
    badgeColor: 'bg-emerald-950 text-emerald-300 border border-emerald-800',
    smartTag: 'AI Form Assistant Active',
    menuGroups: [
      {
        groupLabel: 'Smart Requisitions',
        items: [
          { label: 'Requests Overview', tabId: 'Dashboard', icon: LayoutDashboard },
          { label: 'New Requisition', tabId: 'New Request', icon: PlusCircle, highlight: true },
          { label: 'Pending Approvals', tabId: 'Pending Requests', icon: Clock, showCount: true, countKey: 'pending' },
          { label: 'Approved & Ready', tabId: 'Approved Requests', icon: CheckSquare, showCount: true, countKey: 'approved' },
        ],
      },
      {
        groupLabel: 'Intelligence & History',
        items: [{ label: 'Audit & Request Logs', tabId: 'Request History', icon: History }],
      },
    ],
  },
  Storekeeper: {
    roleTitle: 'Main Store Dispatch',
    badgeColor: 'bg-teal-950 text-teal-300 border border-teal-800',
    smartTag: 'Atomic Stock Deductions On',
    menuGroups: [
      {
        groupLabel: 'Dispatch & Inventory',
        items: [
          { label: 'Dispatch Hub', tabId: 'Dashboard', icon: LayoutDashboard },
          { label: 'Ready for Issuance', tabId: 'Ready Issue', icon: CheckSquare, showCount: true, countKey: 'readyToIssue' },
          { label: 'Stock Inflow & Entry', tabId: 'Stock Entry', icon: PackagePlus },
          { label: 'Low Stock Diagnostic', tabId: 'Reorder Alerts', icon: AlertTriangle, showCount: true, countKey: 'lowStockCount', alert: true },
        ],
      },
      {
        groupLabel: 'Transactional Logs',
        items: [{ label: 'Issue Voucher Archive', tabId: 'Voucher Logs', icon: FileSpreadsheet }],
      },
    ],
  },
  Admin: {
    roleTitle: 'System Admin Control',
    badgeColor: 'bg-rose-950 text-rose-300 border border-rose-800',
    smartTag: 'RBAC & Telemetry Live',
    menuGroups: [
      {
        groupLabel: 'Governance & RBAC',
        items: [{ label: 'System Admin Hub', tabId: 'Dashboard', icon: LayoutDashboard }],
      },
      {
        groupLabel: 'Diagnostics',
        items: [{ label: 'System Audit Logs', tabId: 'Audit Logs', icon: History }],
      },
    ],
  },
};
