import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import AuthContext from './AuthContextDefinition';

const getStoredUser = () => {
  try {
    const storedUser = localStorage.getItem('user');
    return storedUser ? JSON.parse(storedUser) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(getStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }, []);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const response = await api.get('/auth/me', { skipAuthRedirect: true });
        setUser(response.data?.data ?? null);
        if (response.data?.data) {
          localStorage.setItem('user', JSON.stringify(response.data.data));
        }
      } catch (error) {
        if ([401, 403].includes(error?.response?.status)) {
          clearSession();
        }
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, [clearSession]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      localStorage.removeItem('user');
    }
  }, [user]);

  const login = (userData, authToken) => {
    const nextToken = authToken || localStorage.getItem('token');
    setUser(userData);
    setToken(nextToken);
    if (nextToken) localStorage.setItem('token', nextToken);
    if (userData) localStorage.setItem('user', JSON.stringify(userData));
  };

  const logout = async () => {
    await api.post('/auth/logout').catch(() => undefined);
    clearSession();
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

