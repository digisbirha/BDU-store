import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, LogOut, Settings, UserRound } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import LanguageSwitcher from '../LanguageSwitcher';
import ClerkProfileAvatar from './ClerkProfileAvatar';

export default function ClerkAccountMenu({ displayName, onNavigate, onLogout }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const selectItem = (label) => {
    setOpen(false);
    onNavigate(label);
  };

  const handleLogout = () => {
    setOpen(false);
    if (onLogout) {
      onLogout();
      return;
    }
    logout();
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex h-12 items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 pr-2 text-slate-600 shadow-sm transition hover:border-cyan-300 hover:bg-cyan-50"
        aria-label={`${displayName}, Clerk account menu`}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <ClerkProfileAvatar displayName={displayName} profileLabel="Clerk" className="h-8 w-8" interactive={false} />
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Clerk account options"
          className="absolute right-0 top-[calc(100%+8px)] z-[100] w-64 max-w-[calc(100vw-1rem)] rounded-2xl border border-slate-200 bg-white p-2 text-slate-800 shadow-xl shadow-slate-900/15 ring-1 ring-black/5"
        >
          <div className="mb-1 flex items-center gap-3 rounded-xl border-b border-slate-100 px-2 py-3">
            <ClerkProfileAvatar displayName={displayName} profileLabel="Clerk" className="h-10 w-10" interactive={false} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{displayName}</p>
              <p className="text-[10px] font-semibold text-blue-700">Clerk</p>
              {user?.email && <p className="truncate text-[10px] text-slate-500">{user.email}</p>}
            </div>
          </div>

          <button type="button" role="menuitem" onClick={() => selectItem('Profile')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            <UserRound className="h-4 w-4" />
            Profile
          </button>
          <button type="button" role="menuitem" onClick={() => selectItem('Settings')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            <Settings className="h-4 w-4" />
            Settings
          </button>
          <button type="button" role="menuitem" onClick={() => selectItem('Notifications')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            <Bell className="h-4 w-4" />
            Notifications
          </button>
          <div role="separator" className="my-1 border-t border-slate-100" />
          <div className="px-1 py-2">
            <LanguageSwitcher variant="segmented" />
          </div>
          <div role="separator" className="my-1 border-t border-slate-100" />
          <button type="button" role="menuitem" onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-rose-700 transition hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500">
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
