import api from './api';

const profileService = {
  getMyProfile: () => api.get('/profile/me'),
  updateMyProfile: (profile) => api.put('/profile/me', profile),
  changePassword: (currentPassword, newPassword) => api.put('/profile/password', { currentPassword, newPassword }),
  getDirectoryEntry: (userId) => api.get(`/profile/directory/${encodeURIComponent(userId)}`),
};

export default profileService;
