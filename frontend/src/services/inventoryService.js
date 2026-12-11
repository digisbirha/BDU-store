import api from './api';

export const inventoryService = {
  getInventory: (params) => api.get('/inventory', { params }),
  receiveStock: (data) => api.post('/inventory/receive', data),
  adjustStock: (data) => api.post('/inventory/adjust', data),
  getAdjustments: () => api.get('/inventory/adjustments'),
  updateStock: (data) => api.post('/inventory/adjust', data),
  updateUnitCost: (itemId, unitCost, reason) => api.patch(`/inventory/${itemId}/unit-cost`, { unitCost, reason }),
  getLowStockItems: () => api.get('/reports/low-stock-alerts')
};


export default inventoryService;
