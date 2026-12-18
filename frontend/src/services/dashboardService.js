import api from './api';

const dashboardService = {
  stats: () => api.get('/dashboard/stats'),
  headDepartment: () => api.get('/dashboard/department'),
  clerk: () => api.get('/dashboard/clerk'),
  propertyAdmin: () => api.get('/dashboard/property-admin'),
  health: () => api.get('/health'),
};

export default dashboardService;
