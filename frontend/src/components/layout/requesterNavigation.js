import { Boxes, CheckCircle2, FileText, FileWarning, LayoutDashboard, Package, PackageCheck, Plus, Search } from 'lucide-react';

export const REQUESTER_NAV_ITEMS = [
  ['Dashboard', LayoutDashboard],
  ['New Request', Plus],
  ['My Requests', FileText],
  ['Request Tracking', Search],
  ['Material Returns', PackageCheck],
  ['Fixed Asset Returns', Boxes],
  ['Loss Reports', FileWarning],
  ['My Approvals', CheckCircle2],
  ['Items Catalog', Package],
];

export const REQUESTER_NAV_ROUTES = {
  Dashboard: '/dashboard',
  'New Request': '/requests/create',
  'My Requests': '/requests/my-requests',
  'Request Tracking': '/dashboard?section=request-tracking',
  'Material Returns': '/dashboard?section=material-returns',
  'Fixed Asset Returns': '/dashboard?section=fixed-asset-returns',
  'Loss Reports': '/dashboard?section=loss-reports',
  'My Approvals': '/requests/my-approvals',
  'Items Catalog': '/items/catalog',
};
