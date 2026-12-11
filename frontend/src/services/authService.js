import api from './api';

export const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  exchangeGoogleCode: (code) => api.post('/auth/google/exchange', { code }),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout').catch(() => undefined),
  me: () => api.get('/auth/me'),
  updateProfile: (profile) => api.patch('/auth/me', profile),
  changePassword: (currentPassword, newPassword) => api.patch('/auth/change-password', { currentPassword, newPassword }),
};

export default authService;
