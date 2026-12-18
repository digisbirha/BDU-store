import {
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  PackageCheck,
  RefreshCw,
  Users,
} from 'lucide-react';

const clerkNavigationItems = [
  ['Dashboard', LayoutDashboard],
  ['Record Requests', FileText],
  ['Stock Edit Approvals', ClipboardCheck],
  ['Issue Documents', FileSpreadsheet],
  ['Transactions', RefreshCw],
  ['Documents & Files', FileText],
  ['Reports', FileSpreadsheet],
  ['Material Returns', PackageCheck],
  ['Request Tracking', ClipboardCheck],
  ['Request History', RefreshCw],
  ['Users Directory', Users],
];

export default clerkNavigationItems;
