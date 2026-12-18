import api from './api';

const settingsService = {
  systemInfo: () => api.get('/settings/system-info'),
  get: (section) => api.get('/settings', { params: { section } }),
  update: (section, value) => api.patch(`/settings/${section}`, value),
  testEmail: (to) => api.post('/settings/email/test', { to }),
};

export default settingsService;
