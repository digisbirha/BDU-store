import api from './api';

const reportService = {
  summary: (params) => api.get('/reports/summary', { params }),
  stockStatus: () => api.get('/reports/stock-status'),
  lowStock: () => api.get('/reports/low-stock-alerts'),
  auditLog: (params) => api.get('/reports/audit-log', { params }),
  department: () => api.get('/reports/department'),
};

export default reportService;
