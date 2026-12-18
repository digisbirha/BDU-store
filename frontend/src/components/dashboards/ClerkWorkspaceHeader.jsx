import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronRight, Menu, Search } from 'lucide-react';
import ClerkHeaderActions from './ClerkHeaderActions';

export default function ClerkWorkspaceHeader({
  displayName,
  activeLabel,
  onNavigate,
  onLogout,
  onRefresh,
  refreshing = false,
  onMenuClick,
  sidebarCollapsed = false,
  searchQuery,
  onSearchChange,
  searchResults = [],
  onSearchResult,
  searchLoading = false,
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);
  const pageName = activeLabel === 'Dashboard' ? 'Overview' : activeLabel;
  const title = activeLabel === 'Dashboard' ? 'Dashboard overview' : activeLabel;

  useEffect(() => {
    const closeSearch = (event) => {
      if (event.key === 'Escape') setSearchOpen(false);
      if (event.type === 'pointerdown' && !searchRef.current?.contains(event.target)) setSearchOpen(false);
    };
    document.addEventListener('keydown', closeSearch);
    document.addEventListener('pointerdown', closeSearch);
    return () => {
      document.removeEventListener('keydown', closeSearch);
      document.removeEventListener('pointerdown', closeSearch);
    };
  }, []);

  const selectSearchResult = (destination) => {
    setSearchOpen(false);
    onSearchChange('');
    onSearchResult(destination);
  };

  return (
    <header className="sticky top-0 z-20 flex min-h-[72px] flex-wrap items-center justify-between gap-2 border-b border-white/70 bg-white/90 px-3 py-2 shadow-sm backdrop-blur-xl sm:gap-3 sm:px-4 lg:px-7">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          aria-label={sidebarCollapsed ? 'Expand Clerk navigation' : 'Toggle Clerk navigation'}
          title={sidebarCollapsed ? 'Expand navigation' : 'Toggle navigation'}
          onClick={onMenuClick}
          className="shrink-0 rounded-lg p-2 text-slate-600 transition hover:bg-slate-100"
        >
          <Menu className="h-5 w-5 text-slate-500" />
        </button>
        <div className="min-w-0">
          <p className="flex items-center gap-1 truncate text-[9px] font-extrabold uppercase tracking-[0.16em] text-blue-700">
            <span>Clerk operations</span>
            <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate text-slate-600">{pageName}</span>
          </p>
          <h1 className="truncate text-lg font-extrabold text-[#102b50]">{title}</h1>
          <p className="truncate text-[10px] text-slate-500">Welcome back, {displayName}.</p>
        </div>
      </div>

      <div ref={searchRef} className="relative order-3 w-full sm:order-none sm:min-w-[160px] sm:flex-1 sm:max-w-[500px]">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-700" aria-hidden="true" />
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => {
            onSearchChange(event.target.value);
            setSearchOpen(true);
          }}
          onFocus={() => setSearchOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && searchResults[0]) {
              event.preventDefault();
              selectSearchResult(searchResults[0].destination);
            }
          }}
          placeholder="Search pages, recent requests..."
          aria-label="Search Clerk pages and recent requests"
          aria-expanded={searchOpen && Boolean(searchQuery.trim())}
          className="h-10 w-full rounded-full border border-blue-100 bg-gradient-to-r from-white to-blue-50/70 pl-11 pr-4 text-xs font-medium text-slate-700 shadow-inner outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100 sm:h-11"
        />
        {searchOpen && searchQuery.trim() && (
          <div role="listbox" className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/15">
            {searchResults.length ? searchResults.map((result) => (
              <button
                key={result.key}
                type="button"
                role="option"
                aria-selected="false"
                onClick={() => selectSearchResult(result.destination)}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <span className="min-w-0">
                  <b className="block truncate text-xs text-slate-800">{result.title}</b>
                  <small className="mt-0.5 block truncate text-[10px] text-slate-500">{result.detail}</small>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-blue-600" />
              </button>
            )) : (
              <p className="px-3 py-4 text-center text-xs text-slate-500">
                {searchLoading ? 'Loading recent records...' : 'No matching pages or recent records.'}
              </p>
            )}
          </div>
        )}
      </div>

      <ClerkHeaderActions
        displayName={displayName}
        onNavigate={onNavigate}
        onLogout={onLogout}
        onRefresh={onRefresh}
        refreshing={refreshing}
      />
    </header>
  );
}
