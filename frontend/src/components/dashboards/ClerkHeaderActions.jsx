import { useEffect, useState } from 'react';
import { Bell, Clock3, RefreshCw } from 'lucide-react';
import useNotifications from '../../hooks/useNotifications';
import ClerkAccountMenu from './ClerkAccountMenu';

export default function ClerkHeaderActions({
  displayName,
  onNavigate,
  onLogout,
  onRefresh,
  refreshing = false,
}) {
  const [now, setNow] = useState(() => new Date());
  const { unreadCount } = useNotifications({ limit: 1 });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const time = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(now);
  const date = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(now);

  return (
    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onClick={() => onRefresh?.()}
        disabled={refreshing}
        className="hidden h-[64px] min-w-[150px] items-center gap-3 rounded-2xl border-2 border-cyan-100 bg-white px-5 text-left shadow-sm transition hover:border-cyan-300 sm:flex"
        title="Refresh live Clerk data"
        aria-label="Refresh live Clerk data"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cyan-50 text-cyan-600">
          <Clock3 className="h-5 w-5" />
        </span>
        <span>
          <strong className="block text-sm font-black text-slate-900">{time}</strong>
          <small className="block text-[10px] text-slate-500">{date}</small>
        </span>
      </button>

      <button
        type="button"
        onClick={() => onRefresh?.()}
        disabled={refreshing}
        className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-700 disabled:cursor-wait"
        title="Refresh"
        aria-label="Refresh current Clerk page"
      >
        <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
      </button>

      <button
        type="button"
        onClick={() => onNavigate('Notifications')}
        className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-700"
        aria-label={unreadCount > 0 ? `Open notifications, ${unreadCount} unread` : 'Open notifications'}
        title="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-500 px-1 py-0.5 text-center text-[9px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      <ClerkAccountMenu
        displayName={displayName}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />
    </div>
  );
}
