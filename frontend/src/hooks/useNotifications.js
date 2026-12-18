import { useCallback, useEffect, useState } from 'react';
import notificationService from '../services/notificationService';
import { useSocket } from '../context/SocketContextDefinition';

export default function useNotifications({ live = true, page = 1, limit = 50 } = {}) {
  const { socket } = useSocket() || {};
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState({ page, limit, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [notificationResponse, countResponse] = await Promise.all([notificationService.list({ page, limit }), notificationService.unreadCount()]);
      setNotifications(notificationResponse.data.data || []);
      setPagination(notificationResponse.data.pagination || { page, limit, total: 0, pages: 0 });
      setUnreadCount(countResponse.data.data?.count || 0);
    } catch (requestError) {
      setError(requestError);
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      refresh().catch(() => { if (active) setLoading(false); });
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [refresh]);

  useEffect(() => {
    if (!live || !socket) return undefined;
    const handleNotification = (notification) => {
      if (page === 1) setNotifications((current) => [notification, ...current.filter((entry) => entry._id !== notification._id)].slice(0, limit));
      if (!notification.read) setUnreadCount((current) => current + 1);
    };
    socket.on('notification:new', handleNotification);
    return () => socket.off('notification:new', handleNotification);
  }, [live, socket, page, limit]);

  const markRead = useCallback(async (id) => {
    try {
      await notificationService.markRead(id);
      setError(null);
      setNotifications((current) => current.map((notification) => notification._id === id ? { ...notification, read: true, readAt: new Date().toISOString() } : notification));
      setUnreadCount((current) => Math.max(0, current - (notifications.find((notification) => notification._id === id && !notification.read) ? 1 : 0)));
    } catch (requestError) {
      setError(requestError);
      throw requestError;
    }
  }, [notifications]);

  const markAllRead = useCallback(async () => {
    try {
      await notificationService.markAllRead();
      setError(null);
      setNotifications((current) => current.map((notification) => ({ ...notification, read: true, readAt: new Date().toISOString() })));
      setUnreadCount(0);
    } catch (requestError) {
      setError(requestError);
      throw requestError;
    }
  }, []);

  return { notifications, unreadCount, pagination, loading, error, refresh, markRead, markAllRead, live };
}
