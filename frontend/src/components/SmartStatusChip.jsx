import { Clock, CheckCircle2, UserCheck, PackageCheck, XCircle } from 'lucide-react';

const STATUS_CONFIG = {
  Pending: {
    bg: 'ux-status-warning',
    icon: Clock,
    label: 'Awaiting Approval'
  },
  Approved: {
    bg: 'ux-status-info',
    icon: CheckCircle2,
    label: 'Approved'
  },
  Assigned: {
    bg: 'ux-status-info',
    icon: UserCheck,
    label: 'Assigned to Clerk'
  },
  Issued: {
    bg: 'ux-status-success',
    icon: PackageCheck,
    label: 'Issued & Completed'
  },
  Rejected: {
    bg: 'ux-status-danger',
    icon: XCircle,
    label: 'Rejected'
  }
};

export default function SmartStatusChip({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.Pending;
  const Icon = config.icon;

  return (
    <span className={`ux-badge ${config.bg}`}>
      <Icon className="w-3.5 h-3.5" />
      {config.label}
    </span>
  );
}