import { useState } from 'react';
import { ChevronRight, Menu, Search } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import RequesterHeaderActions from './RequesterHeaderActions';
import RequesterSidebar from './RequesterSidebar';

export default function RequesterWorkspaceHeader({
  title,
  activeLabel,
  description,
  onNavigate,
  onToggleSidebar,
  sidebarCollapsed = false,
  onRefresh,
  isRefreshing = false,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchValue, setSearchValue] = useState(() => (
    location.pathname === '/requests/my-requests'
      ? new URLSearchParams(location.search).get('search') || ''
      : ''
  ));
  const displayName = user?.name || 'Requester';

  const toggleNavigation = () => {
    if (window.matchMedia('(min-width: 768px)').matches) {
      onToggleSidebar();
      return;
    }

    setMobileNavOpen((open) => !open);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const query = searchValue.trim();
    navigate(`/requests/my-requests${query ? `?search=${encodeURIComponent(query)}` : ''}`);
  };

  const closeMobileNavigation = () => setMobileNavOpen(false);

  return (
    <>
      <header className="ux-topbar relative z-40 flex min-h-[72px] flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 px-4 py-2 sm:px-5 lg:px-8 xl:flex-nowrap">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={toggleNavigation}
            className="shrink-0 rounded-xl p-2 text-sky-700 transition hover:bg-sky-50"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Toggle navigation'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Toggle navigation'}
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">
              <span>Dashboard</span>
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
              <span className="truncate text-slate-800">{activeLabel}</span>
            </div>
            <h1 className="mt-1 truncate text-lg font-extrabold text-[#0b2f68] sm:text-xl">{title}</h1>
            <p className="truncate text-[11px] text-slate-500">{description || `Welcome back, ${displayName}.`}</p>
          </div>
        </div>

        <form onSubmit={submitSearch} role="search" className="order-3 w-full sm:flex-1 xl:order-none xl:min-w-[180px] xl:max-w-[740px]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-700" aria-hidden="true" />
            <input
              type="search"
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="Search requests, documents..."
              aria-label="Search requests and documents"
              className="h-11 w-full rounded-full border border-blue-100 bg-gradient-to-r from-white to-blue-50/70 pl-11 pr-4 text-xs text-slate-700 shadow-inner outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100"
            />
          </label>
        </form>

        <RequesterHeaderActions onRefresh={onRefresh} isRefreshing={isRefreshing} />
      </header>

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/45 md:hidden"
          role="presentation"
          onClick={closeMobileNavigation}
        >
          <div className="h-full" onClick={(event) => event.stopPropagation()}>
            <RequesterSidebar
              mobile
              activeLabel={activeLabel}
              onNavigate={(label) => {
                closeMobileNavigation();
                onNavigate(label);
              }}
              onClose={closeMobileNavigation}
            />
          </div>
        </div>
      )}
    </>
  );
}
