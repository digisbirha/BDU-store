import { X } from 'lucide-react';
import bduLogo from '../../assets/logo.png';
import requesterSidebarCampus from '../../assets/image5.png';
import { REQUESTER_NAV_ITEMS } from './requesterNavigation';

export default function RequesterSidebar({ activeLabel, onNavigate, pendingCount = 0, mobile = false, onClose, collapsed = false }) {
  const asideClass = mobile
    ? 'flex h-full w-72 shrink-0 flex-col bg-gradient-to-b from-[#052653] via-[#073875] to-[#061d43] text-white shadow-2xl'
    : `sticky top-0 hidden h-screen shrink-0 flex-col bg-gradient-to-b from-[#052653] via-[#073875] to-[#061d43] text-white transition-[width] duration-200 md:flex ${collapsed ? 'w-20' : 'w-72'}`;
  const dashboardItem = REQUESTER_NAV_ITEMS.find(([label]) => label === 'Dashboard');
  const otherNavItems = REQUESTER_NAV_ITEMS.filter(([label]) => label !== 'Dashboard');
  const renderNavItem = ([label, Icon]) => (
    <button
      key={label}
      type="button"
      onClick={() => onNavigate(label)}
      aria-current={activeLabel === label ? 'page' : undefined}
      title={collapsed && !mobile ? label : undefined}
      className={`flex min-h-10 w-full items-center ${collapsed && !mobile ? 'justify-center px-2' : 'gap-3 px-3.5'} rounded-xl py-2 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-300 ${
        activeLabel === label
          ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-950/25 ring-1 ring-white/10'
          : 'text-slate-100 hover:bg-white/10'
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {(!collapsed || mobile) && <span className="min-w-0 flex-1">{label}</span>}
      {(!collapsed || mobile) && label === 'My Approvals' && pendingCount > 0 && (
        <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-950">{pendingCount}</span>
      )}
    </button>
  );

  return (
    <aside className={asideClass}>
      <div className={`relative flex h-36 shrink-0 flex-col items-center justify-center border-b border-white/15 text-center ${collapsed && !mobile ? 'px-2' : 'px-5'}`}>
        {mobile && (
          <button type="button" onClick={onClose} className="absolute right-3 top-3 rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white" aria-label="Close navigation">
            <X className="h-5 w-5" />
          </button>
        )}
        <div className={`flex items-center justify-center rounded-2xl bg-white p-1.5 shadow-sm ${collapsed && !mobile ? 'h-10 w-10' : 'h-12 w-12'}`}>
          <img src={bduLogo} alt="BDU" className="h-full w-full object-contain" />
        </div>
        {(!collapsed || mobile) && <><p className="mt-3 text-xs font-black uppercase tracking-[0.2em] text-emerald-200">BDU</p><p className="mt-0.5 text-xs font-medium text-slate-100">User workspace</p></>}
      </div>

      <nav aria-label="Requester navigation" className="flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 px-3 pt-3">{renderNavItem(dashboardItem)}</div>
        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {otherNavItems.map(renderNavItem)}
        </div>
      </nav>
      {(!collapsed || mobile) && <div className="relative mt-auto flex h-24 shrink-0 flex-col justify-end overflow-hidden border-t border-white/10 px-4 py-3">
        <img src={requesterSidebarCampus} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-[center_58%] opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#041a3d] via-[#062b58]/75 to-transparent" />
        <p className="relative text-[9px] font-black uppercase tracking-[0.14em] text-amber-300">Bahir Dar University</p>
        <p className="relative mt-1 text-[9px] font-semibold text-white/90">Smart Store for a smarter future</p>
      </div>}
    </aside>
  );
}
