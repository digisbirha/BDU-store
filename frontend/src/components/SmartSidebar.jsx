import { LogOut, ChevronRight, Sparkles, Cpu, Activity } from 'lucide-react';
import { normalizeRoleKey, SMART_ROLE_SIDEBAR_NAV } from '../config/smartSidebarNavigation';
import bduLogo from '../assets/logo.png';

export default function SmartSidebar({ 
  currentUser, 
  activeTab, 
  setActiveTab, 
  telemetryMetrics = {}, 
  onLogout 
}) {
  const roleKey = normalizeRoleKey(currentUser?.role);
  const roleConfig = SMART_ROLE_SIDEBAR_NAV[roleKey];

  return (
    <aside className="ux-sidebar w-64 text-white flex flex-col justify-between h-screen flex-shrink-0 select-none">
      
      {/* BRANDING & SMART TELEMETRY HEADER */}
      <div className="p-4 space-y-3">
        
        {/* Institutional Identity */}
        <div className="flex items-center gap-3 px-2.5 py-2 rounded-xl bg-black/25 border border-emerald-900/60 backdrop-blur-md">
          <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center p-1 shadow-md flex-shrink-0">
            <img src={bduLogo} alt="Bahir Dar University logo" className="w-full h-full object-contain" />
          </div>
          <div className="overflow-hidden">
            <h1 className="text-xs font-black tracking-tight text-white uppercase truncate">
              BDU Smart Store
            </h1>
            <p className="text-[10px] font-semibold text-emerald-400 truncate flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Bahir Dar University
            </p>
          </div>
        </div>

        {/* Dynamic Portal & Smart Engine Badge */}
        <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-800/40 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400/90 flex items-center gap-1">
              <Cpu className="w-3 h-3 text-emerald-400" /> Active Portal
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${roleConfig.badgeColor}`}>
              {roleConfig.roleTitle}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-300/90 bg-black/20 px-2 py-1 rounded-lg border border-emerald-900/30">
            <Sparkles className="w-3 h-3 text-amber-400 flex-shrink-0 animate-spin" style={{ animationDuration: '6s' }} />
            <span className="truncate">{roleConfig.smartTag}</span>
          </div>
        </div>

        {/* ROLE-SPECIFIC NAVIGATION GROUPS */}
        <nav className="space-y-4 overflow-y-auto max-h-[calc(100vh-270px)] pr-1 custom-scrollbar">
          {roleConfig.menuGroups.map((group, idx) => (
            <div key={idx} className="space-y-1">
              <p className="text-[10px] font-black text-emerald-500/80 px-3 uppercase tracking-wider flex items-center justify-between">
                <span>{group.groupLabel}</span>
              </p>

              {group.items.map((item) => {
                const IconComponent = item.icon;
                const isActive = activeTab === item.tabId;
                const metricCount = telemetryMetrics[item.countKey] || 0;

                return (
                  <button
                    key={item.tabId}
                    onClick={() => setActiveTab(item.tabId)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                      isActive
                        ? 'bg-[#004d25] text-white shadow-lg border border-emerald-500/50 ring-1 ring-emerald-500/30'
                        : item.highlight
                        ? 'bg-emerald-900/30 text-emerald-200 border border-emerald-700/40 hover:bg-emerald-800/50'
                        : 'text-slate-300 hover:bg-emerald-900/30 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <IconComponent
                        className={`w-4 h-4 flex-shrink-0 transition-colors ${
                          isActive ? 'text-emerald-300' : 'text-slate-400 group-hover:text-white'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {/* AI or Logic Feature Tag */}
                      {item.smartChip && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/60 hidden sm:inline-block">
                          {item.smartChip}
                        </span>
                      )}

                      {/* Real-Time Telemetry Count Badge */}
                      {item.showCount && metricCount > 0 && (
                        <span
                          className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full shadow-sm ${
                            item.alert
                              ? 'bg-rose-500 text-white animate-bounce'
                              : 'bg-amber-400 text-slate-950'
                          }`}
                        >
                          {metricCount}
                        </span>
                      )}

                      {isActive && <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* USER CONTEXT & LOGOUT FOOTER */}
      <div className="p-3.5 border-t border-emerald-900/60 bg-black/30 space-y-2.5 backdrop-blur-md">
        
        {/* User Telemetry Card */}
        <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl bg-emerald-950/40 border border-emerald-800/30">
          <div className="w-8 h-8 rounded-full bg-[#004d25] text-emerald-200 font-bold flex items-center justify-center text-xs border border-emerald-500 flex-shrink-0 shadow-inner">
            {currentUser?.name?.charAt(0) || 'U'}
          </div>
          <div className="overflow-hidden leading-tight">
            <p className="text-xs font-bold text-slate-100 truncate">{currentUser?.name || 'User Account'}</p>
            <p className="text-[10px] text-emerald-400/90 truncate flex items-center gap-1">
              <Activity className="w-2.5 h-2.5 text-emerald-400" />
              <span>{currentUser?.department || 'BDU Member'}</span>
            </p>
          </div>
        </div>

        {/* Logout Control */}
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-rose-300 hover:text-white hover:bg-rose-950/50 bg-rose-950/20 border border-rose-900/40 rounded-xl transition-all shadow-sm"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Exit System</span>
        </button>
      </div>

    </aside>
  );
}