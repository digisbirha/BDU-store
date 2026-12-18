import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Activity, Bell, ChevronDown, LogOut, UserRound } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import LanguageSwitcher from '../LanguageSwitcher';

export default function RequesterAccountMenu() {
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const menuPanelRef = useRef(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (
        menuRef.current && !menuRef.current.contains(event.target) &&
        menuPanelRef.current && !menuPanelRef.current.contains(event.target)
      ) setOpen(false);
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

  useLayoutEffect(() => {
    if (!open) return undefined;
    const updateMenuPosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const menuWidth = Math.min(208, window.innerWidth - 16);
      const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8));
      const estimatedMenuHeight = 184;
      const below = rect.bottom + 8;
      const top = below + estimatedMenuHeight <= window.innerHeight
        ? below
        : Math.max(8, rect.top - estimatedMenuHeight - 8);
      setMenuPosition({ top, left });
    };
    updateMenuPosition();
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);
    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
    };
  }, [open]);

  const navigateTo = (path) => {
    setOpen(false);
    navigate(path);
  };
  const itemClass = (path) => {
    const [itemPath, itemHash] = path.split('#');
    const isActive = pathname === itemPath && (!itemHash || hash === `#${itemHash}`);
    return `flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[11px] font-semibold ${
      isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700 hover:bg-slate-100'
    }`;
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Open profile and account options"
        title="Account options"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-current={pathname === '/profile' ? 'page' : undefined}
        className={`inline-flex items-center gap-2 rounded-xl border px-2 py-1.5 text-left text-xs font-semibold shadow-sm transition sm:rounded-2xl ${
          pathname === '/profile'
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
            : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50'
        }`}
      >
        <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-emerald-200 bg-emerald-50 sm:h-9 sm:w-9">
          {user?.profilePhoto ? (
            <img src={user.profilePhoto} alt="" className="h-full w-full object-cover" />
          ) : (
            <UserRound className="h-4 w-4 text-emerald-700" />
          )}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && createPortal(
        <div ref={menuPanelRef} role="menu" aria-label="Account options" style={{ top: menuPosition.top, left: menuPosition.left }} className="fixed z-[1000] w-52 max-w-[calc(100vw-1rem)] rounded-xl border border-slate-200 bg-white p-2 text-slate-800 shadow-xl">
          <button type="button" role="menuitem" aria-current={pathname === '/profile' ? 'page' : undefined} onClick={() => navigateTo('/profile')} className={itemClass('/profile')}>
            <UserRound className="h-4 w-4" />
            Profile
          </button>
          <button type="button" role="menuitem" aria-current={pathname === '/dashboard' && hash === '#request-activity' ? 'location' : undefined} onClick={() => navigateTo('/dashboard#request-activity')} className={itemClass('/dashboard#request-activity')}>
            <Activity className="h-4 w-4" />
            System Activity
          </button>
          <button type="button" role="menuitem" aria-current={pathname === '/notifications' ? 'page' : undefined} onClick={() => navigateTo('/notifications')} className={itemClass('/notifications')}>
            <Bell className="h-4 w-4" />
            Notifications
          </button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); logout(); navigate('/login'); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[11px] font-semibold text-rose-700 hover:bg-rose-50">
            <LogOut className="h-4 w-4" />
            Logout
          </button>
          <div role="separator" className="my-1 border-t border-slate-100" />
          <div className="flex justify-end px-1 pt-1">
            <LanguageSwitcher compact />
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
