import api from './api';

const masterDataService = {
  categories: (params) => api.get('/master-data/categories', { params }),
  createCategory: (data) => api.post('/master-data/categories', data),
  updateCategory: (id, data) => api.patch(`/master-data/categories/${id}`, data),
  deleteCategory: (id) => api.delete(`/master-data/categories/${id}`),
  items: (params) => api.get('/master-data/items', { params }),
  createItem: (data) => api.post('/master-data/items', data),
  bulkCreateItems: (items) => api.post('/master-data/items/bulk', { items }),
  updateItem: (id, data) => api.patch(`/master-data/items/${id}`, data),
  deleteItem: (id) => api.delete(`/master-data/items/${id}`),
  locations: (params) => api.get('/master-data/locations', { params }),
  createLocation: (data) => api.post('/master-data/locations', data),
  updateLocation: (id, data) => api.patch(`/master-data/locations/${id}`, data),
  updateLocationStatus: (id, isActive) => api.patch(`/master-data/locations/${id}/status`, { isActive }),
};

export default masterDataService;