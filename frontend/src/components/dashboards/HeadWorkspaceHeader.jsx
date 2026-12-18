import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Clock3,
  Menu,
  RefreshCw,
  Search,
} from 'lucide-react';
import LanguageSwitcher from '../LanguageSwitcher';

function getInitials(name) {
  return (name || 'Head')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export default function HeadWorkspaceHeader({
  user,
  activeNav,
  requests = [],
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onRefresh,
  loading,
  unreadCount,
  onNavigate,
  onLogout,
  onToggleNavigation,
}) {
  const [clockNow, setClockNow] = useState(() => new Date());
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const headerRef = useRef(null);
  const displayName = user?.name || 'Head';
  const pageTitle = activeNav === 'Dashboard' ? 'Head Dashboard' : activeNav;

  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];

    return requests.filter((request) => {
      const documents = [
        ...(Array.isArray(request.documents) ? request.documents : []),
        ...(Array.isArray(request.attachments) ? request.attachments : []),
        request.printDocument,
      ].filter(Boolean);
      const documentText = documents.map((document) => (
        typeof document === 'string'
          ? document
          : `${document.originalName || ''} ${document.fileName || ''} ${document.documentNumber || ''}`
      )).join(' ');
      const searchableText = [
        request.requestId,
        request.requestedBy?.name,
        request.requester?.name,
        request.requester?.email,
        request.department,
        request.status,
        request.purpose,
        request.justification,
        request.items?.map((line) => `${line.item?.name || ''} ${line.item?.assetId || ''}`).join(' '),
        documentText,
      ].filter(Boolean).join(' ').toLowerCase();
      return searchableText.includes(query);
    }).slice(0, 6);
  }, [requests, searchQuery]);

  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!searchOpen && !profileOpen) return undefined;
    const closeMenus = (event) => {
      if (event.type === 'keydown' && event.key === 'Escape') {
        setSearchOpen(false);
        setProfileOpen(false);
      } else if (event.type === 'pointerdown' && !headerRef.current?.contains(event.target)) {
        setSearchOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('pointerdown', closeMenus);
    document.addEventListener('keydown', closeMenus);
    return () => {
      document.removeEventListener('pointerdown', closeMenus);
      document.removeEventListener('keydown', closeMenus);
    };
  }, [profileOpen, searchOpen]);

  const submitSearch = (event) => {
    event.preventDefault();
    setSearchOpen(false);
    onSearchSubmit();
  };

  return (
    <header ref={headerRef} className="sticky top-0 z-30 flex min-h-[88px] flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleNavigation}
          className="shrink-0 rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          aria-label="Toggle Head navigation"
          title="Toggle navigation"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-500">
            <span>Dashboard</span>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <span className="truncate text-slate-900">{activeNav}</span>
          </div>
          <h1 className="mt-1 truncate text-xl font-black tracking-tight text-slate-950">{pageTitle}</h1>
          <p className="truncate text-xs text-slate-500">Welcome back, {displayName} · {user?.department || 'Department unavailable'}</p>
        </div>
      </div>

      <div className="relative order-3 w-full xl:order-none xl:min-w-[220px] xl:max-w-[520px] xl:flex-1">
        <form className="relative" role="search" onSubmit={submitSearch}>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-700" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => {
              onSearchChange(event.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            placeholder="Search requests, documents..."
            aria-label="Search department requests and documents"
            aria-expanded={searchOpen && Boolean(searchQuery.trim())}
            aria-controls="head-workspace-search-results"
            className="h-11 w-full rounded-full border border-blue-100 bg-gradient-to-r from-[#f1f6ff] to-[#e9f1ff] pl-11 pr-24 text-xs font-medium text-slate-700 shadow-inner outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100"
          />
          <button type="submit" className="absolute right-1 top-1 flex h-9 items-center rounded-full bg-blue-700 px-4 text-[10px] font-extrabold text-white shadow-sm transition hover:bg-blue-800">
            Search
          </button>
        </form>
        {searchOpen && searchQuery.trim() && (
          <div id="head-workspace-search-results" role="listbox" className="absolute left-0 right-0 top-[calc(100%+8px)] z-[70] overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/15">
            {searchResults.length ? searchResults.map((request) => (
              <button
                key={request._id || request.requestId}
                type="button"
                role="option"
                aria-selected="false"
                onClick={() => {
                  onSearchChange(request.requestId || '');
                  setSearchOpen(false);
                  onSearchSubmit();
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <span className="min-w-0">
                  <b className="block truncate text-xs text-slate-800">{request.requestId || 'Department request'}</b>
                  <small className="mt-0.5 block truncate text-[10px] text-slate-500">{request.requester?.name || request.requestedBy?.name || 'Requester'} · {request.department || 'Department'} · {request.items?.[0]?.item?.name || 'Request details'}</small>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
              </button>
            )) : (
              <p className="px-3 py-4 text-center text-xs text-slate-500">No matching requests or documents found.</p>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div className="hidden items-center gap-2.5 rounded-2xl border border-emerald-200 bg-white px-3 py-1.5 shadow-sm md:flex">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Clock3 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-[5rem]">
            <time dateTime={clockNow.toISOString()} className="block text-sm font-extrabold leading-5 text-slate-900">
              {clockNow.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
            </time>
            <span className="block text-[10px] font-medium text-slate-500">
              {clockNow.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
          </span>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-wait disabled:opacity-60"
          aria-label="Refresh dashboard data"
          title="Refresh live dashboard data"
        >
          <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('Notifications')}
          className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          aria-label={unreadCount ? `Open notifications, ${unreadCount} unread` : 'Open notifications'}
          title="Notifications"
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
          {unreadCount > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-500 px-1.5 py-0.5 text-center text-[9px] font-bold text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((open) => !open)}
            className="flex h-11 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-2 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            aria-label={`${displayName}, Head approver account menu`}
          >
            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-emerald-50 text-xs font-black text-emerald-800 ring-1 ring-emerald-200">
              {user?.profilePhoto ? <img src={user.profilePhoto} alt="" className="h-full w-full object-cover" /> : getInitials(displayName)}
            </div>
            <span className="hidden max-w-32 text-left sm:block">
              <span className="block truncate text-xs font-bold text-slate-900">{displayName}</span>
              <span className="block text-[10px] text-slate-500">Head approver</span>
            </span>
            <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${profileOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {profileOpen && (
            <div role="menu" className="absolute right-0 top-full z-[70] mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/15">
              <div className="border-b border-slate-100 px-3 py-2">
                <p className="truncate text-xs font-bold text-slate-900">{displayName}</p>
                <p className="mt-0.5 truncate text-[10px] text-slate-500">{user?.email || user?.department || 'Head approver'}</p>
              </div>
              <button type="button" role="menuitem" onClick={() => { setProfileOpen(false); onNavigate('Notifications'); }} className="mt-1 w-full rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700">
                Notifications <span className="float-right rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">{unreadCount} unread</span>
              </button>
              <button type="button" role="menuitem" onClick={() => { setProfileOpen(false); onNavigate('Profile'); }} className="w-full rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700">Profile</button>
              <div className="my-1 border-t border-slate-100" />
              <div className="px-2 py-2">
                <p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">Language</p>
                <LanguageSwitcher compact className="w-full" />
              </div>
              <div className="my-1 border-t border-slate-100" />
              <button type="button" role="menuitem" onClick={onLogout} className="w-full rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-rose-700 transition hover:bg-rose-50">Log out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
