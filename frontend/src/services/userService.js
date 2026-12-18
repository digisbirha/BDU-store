import api from './api';

const userService = {
  list: (params) => api.get('/users', { params }),
  directory: (params) => api.get('/users/directory', { params }),
  get: (userId) => api.get(`/users/${userId}`),
  activity: (userId, params) => api.get(`/users/${userId}/activity`, { params }),
  create: (data) => api.post('/users', data),
  bulkCreate: (users) => api.post('/users/bulk', { users }),
  updateAccess: (userId, data) => api.patch(`/users/${userId}/role`, data),
  updateStatus: (userId, status) => api.patch(`/users/${userId}/status`, { status }),
  resetPassword: (userId, newPassword) => api.patch(`/users/${userId}/password`, { newPassword }),
  department: () => api.get('/users/department'),
  storekeepers: () => api.get('/users/storekeepers'),
  approve: (userId, data) => api.post(`/users/${userId}/approve`, data),
  reject: (userId, reason) => api.post(`/users/${userId}/reject`, { reason }),
};

export default userService;
