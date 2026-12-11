import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const eventMap = {
  'request:created': 'REQUEST_CREATED',
  'request:status_updated': 'STATUS_UPDATED',
  'request:assigned': 'ASSIGNED',
  'notification:new': 'NOTIFICATION',
};

export default function useSmartSocket(currentUser, onEventReceived) {
  const socketRef = useRef(null);

  useEffect(() => {
    const userId = currentUser?._id || currentUser?.id;
    const token = localStorage.getItem('token');

    if (!userId || !token) return undefined;

    const socket = io(SOCKET_URL, {
      auth: { token },
      withCredentials: true,
    });
    socketRef.current = socket;

    const handlers = Object.entries(eventMap).map(([eventName, eventType]) => {
      const handler = (payload) => {
        const eventPayload = payload?.requisition || payload;
        onEventReceived(eventType, eventPayload);
      };
      socket.on(eventName, handler);
      return [eventName, handler];
    });

    return () => {
      handlers.forEach(([eventName, handler]) => socket.off(eventName, handler));
      socket.disconnect();
      socketRef.current = null;
    };
  }, [currentUser, onEventReceived]);

  return socketRef;
}
