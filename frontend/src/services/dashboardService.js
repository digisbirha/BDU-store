import api from './api';

const dashboardService = {
  stats: () => api.get('/dashboard/stats'),
  clerk: () => api.get('/dashboard/clerk'),
  propertyAdmin: () => api.get('/dashboard/property-admin'),
  health: () => api.get('/health'),
};

export default dashboardService;
