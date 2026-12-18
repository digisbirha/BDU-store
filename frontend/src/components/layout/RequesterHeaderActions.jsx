import { Bell, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useNotifications from '../../hooks/useNotifications';
import RequesterAccountMenu from './RequesterAccountMenu';
import RequesterHeaderClock from './RequesterHeaderClock';

function NotificationButton({ unreadCount, onClick, panel }) {
  const badgeLabel = unreadCount > 99 ? '99+' : unreadCount;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onClick}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 sm:h-12 sm:w-12 sm:rounded-2xl"
        aria-label={unreadCount > 0 ? `Open notifications, ${unreadCount} unread` : 'Open notifications'}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-rose-500 px-1 py-0.5 text-center text-[10px] font-bold text-white">
            {badgeLabel}
          </span>
        )}
      </button>
      {panel}
    </div>
  );
}

function LiveNotificationButton({ onClick, panel }) {
  const { unreadCount } = useNotifications({ limit: 1 });
  return <NotificationButton unreadCount={unreadCount} onClick={onClick} panel={panel} />;
}

export default function RequesterHeaderActions({
  unreadCount,
  onNotificationsClick,
  notificationPanel,
  onRefresh,
  isRefreshing = false,
}) {
  const navigate = useNavigate();
  const handleNotificationsClick = onNotificationsClick || (() => navigate('/notifications'));

  return (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
      <RequesterHeaderClock />
      <button
        type="button"
        onClick={onRefresh || (() => window.location.reload())}
        disabled={isRefreshing}
        aria-label="Refresh current page"
        title="Refresh"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-wait disabled:opacity-60 sm:h-12 sm:w-12 sm:rounded-2xl"
      >
        <RefreshCw className={`h-4 w-4 sm:h-5 sm:w-5 ${isRefreshing ? 'animate-spin' : ''}`} />
      </button>
      {typeof unreadCount === 'number' ? (
        <NotificationButton
          unreadCount={unreadCount}
          onClick={handleNotificationsClick}
          panel={notificationPanel}
        />
      ) : (
        <LiveNotificationButton onClick={handleNotificationsClick} panel={notificationPanel} />
      )}
      <RequesterAccountMenu />
    </div>
  );
}
