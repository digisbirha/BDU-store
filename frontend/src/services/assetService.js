import api from './api';

const assetService = {
  list: (params) => api.get('/assets', { params }),
  get: (assetId) => api.get(`/assets/${assetId}`),
  create: (data) => api.post('/assets', data),
  assign: (data) => api.post('/assets/assign', data),
  acknowledgeReceipt: (assetId, data) => api.patch(`/assets/${assetId}/receipt`, data),
  requestReturn: (assetId, data) => api.post(`/assets/${assetId}/return-requests`, data),
  listReturns: (params) => api.get('/assets/returns', { params }),
  receiveReturn: (returnId, data) => api.patch(`/assets/returns/${returnId}/receive`, data),
  verifyReturn: (returnId, data) => api.patch(`/assets/returns/${returnId}/verify`, data),
  updateCondition: (assetId, data) => api.patch(`/assets/${assetId}/condition`, data),
  retire: (assetId, data) => api.patch(`/assets/${assetId}/retire`, data),
  transfer: (assetId, data) => api.patch(`/assets/${assetId}/transfer`, data),
  reportLost: (assetId, data) => api.post(`/assets/${assetId}/lost`, data),
  recover: (assetId, data) => api.patch(`/assets/${assetId}/recover`, data),
  listLostCases: () => api.get('/assets/lost-cases'),
  updateLostCase: (caseId, data) => api.patch(`/assets/lost-cases/${caseId}`, data),
};

export default assetService;
