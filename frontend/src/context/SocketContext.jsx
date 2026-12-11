import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../hooks/useAuth';
import { SocketContext } from './SocketContextDefinition';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const SocketProvider = ({ children, currentUser, onEventReceived }) => {
  const auth = useAuth();
  const authenticatedUser = currentUser || auth?.user;
  const [socket, setSocket] = useState(null);
  const [connectionState, setConnectionState] = useState('disconnected');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!authenticatedUser || !token) return undefined;

    const connection = io(SOCKET_URL, { auth: { token }, withCredentials: true });
    const handleConnect = () => {
      setSocket(connection);
      setConnectionState('connected');
    };
    const handleDisconnect = () => {
      setSocket(null);
      setConnectionState('disconnected');
    };
    const handleConnectError = () => setConnectionState('error');
    const handleEvent = (payload) => onEventReceived?.(payload);

    connection.on('connect', handleConnect);
    connection.on('disconnect', handleDisconnect);
    connection.on('connect_error', handleConnectError);
    connection.onAny((eventName, payload) => {
      if (eventName.startsWith('request:') || eventName === 'notification:new') handleEvent({ eventName, payload });
    });
    return () => {
      connection.disconnect();
    };
  }, [authenticatedUser, onEventReceived]);

  return (
    <SocketContext.Provider value={{ socket, connectionState }}>
      {children}
    </SocketContext.Provider>
  );
};
