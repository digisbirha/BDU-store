import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCheck,
  Clock3,
  X,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import RequesterHeaderTools from './RequesterHeaderTools';
import { useAuth } from '../../hooks/useAuth';
import notificationService from '../../services/notificationService';
import SmartOperationsLauncher from '../SmartOperationsLauncher';

function normalizeNotification(notification) {
  const title = notification.title || notification.message || 'Workspace update';
  return {
    id: notification._id || notification.id,
    title,
    message: notification.message || notification.detail || 'You have a new workflow update.',
    read: Boolean(notification.read),
    createdAt: notification.createdAt || notification.date || new Date().toISOString(),
  };
}

export default function RequesterGlobalTools() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { logout, user } = useAuth();
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const loadNotifications = async () => {
    try {
      const response = await notificationService.list();
      const nextNotifications = (Array.isArray(response.data?.data) ? response.data.data : []).map(normalizeNotification);
      setNotifications(nextNotifications);
    } catch {
      setNotifications([]);
    }
  };

  useEffect(() => {
    void loadNotifications();
    const intervalId = window.setInterval(() => {
      void loadNotifications();
    }, 60000);

    return () => window.clearInterval(intervalId);
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications],
  );

  const recentNotifications = notifications.slice(0, 4);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {user?.role === 'requester' && pathname !== '/dashboard' && <SmartOperationsLauncher role="Requester" />}
      <RequesterHeaderTools unreadCount={unreadCount} />
      {notificationOpen && (
        <div className="fixed bottom-24 right-5 z-40 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl ring-1 ring-slate-200">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">
                Live notifications
              </p>
              <h2 className="mt-1 text-sm font-extrabold text-slate-900">Recent workflow activity</h2>
            </div>
            <button
              type="button"
              onClick={() => setNotificationOpen(false)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
              aria-label="Close notifications"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-2">
            {recentNotifications.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
                No notifications yet. Your workflow is clear right now.
              </div>
            ) : (
              recentNotifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => {
                    setNotificationOpen(false);
                    navigate('/notifications');
                  }}
                  className="flex w-full items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50"
                >
                  <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                    {notification.read ? <CheckCheck className="h-4 w-4" /> : <Clock3 className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                      {notification.read ? 'Read' : 'New'}
                    </p>
                    <p className="mt-1 text-xs font-extrabold text-slate-900">{notification.title}</p>
                    <p className="mt-1 text-[11px] leading-5 text-slate-600">{notification.message}</p>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setNotificationOpen(false);
                navigate('/notifications');
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-[10px] font-bold text-white hover:bg-emerald-800"
            >
              Open notifications
              <ArrowRight className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                setNotificationOpen(false);
                navigate('/profile');
              }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
            >
              View profile
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] font-bold text-rose-700 hover:bg-rose-100"
            >
              Logout
            </button>
          </div>
        </div>
      )}

    </>
  );
}
