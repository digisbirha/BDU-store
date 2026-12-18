import api from './api';

export const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  exchangeGoogleCode: (code) => api.post('/auth/google/exchange', { code }),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout').catch(() => undefined),
  me: () => api.get('/auth/me'),
  updateProfile: (profile) => api.patch('/auth/me', profile),
  updateProfilePhoto: async (user, profilePhoto) => {
    if (!user?.name || !user?.email) throw new Error('Your account details are not ready. Please reload and try again.');
    const response = await api.patch('/auth/me', {
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      profilePhoto,
    });
    if (!response.data?.data) throw new Error('The server did not return the updated profile.');
    return response.data.data;
  },
  changePassword: (currentPassword, newPassword) => api.patch('/auth/change-password', { currentPassword, newPassword }),
};

export default authService;
