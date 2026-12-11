import api from './api';

export const createRequest = (data) => api.post('/requests', data);
export const updateRequest = (requestId, data) => api.patch(`/requests/${requestId}`, data);
export const submitRequest = (requestId) => api.patch(`/requests/${requestId}/submit`);
export const cancelRequest = (requestId, reason) => api.patch(`/requests/${requestId}/cancel`, { reason });
export const acknowledgeRequestReceipt = (requestId, notes = '') => api.patch(`/requests/${requestId}/receipt`, { notes });
export const getMyRequests = () => api.get('/requests/my-requests');
export const getHeadRequests = () => api.get('/requests/head-requests');
export const getClerkQueue = () => api.get('/requests/clerk-queue');
export const getClerkHistory = (params) => api.get('/requests/clerk-history', { params });
export const verifyRequest = (requestId) => api.patch(`/requests/${requestId}/verify`);
export const returnRequestForCorrection = (requestId, comments) => api.patch(`/requests/${requestId}/return-correction`, { comments });
export const getRequest = (requestId) => api.get(`/requests/${requestId}`);
export const decideRequest = (requestId, status, rejectionReason, approvedQuantities = {}) => api.patch(`/requests/${requestId}/approve`, { status, rejectionReason, approvedQuantities });
export const getPendingRequests = () => api.get('/requests/head-requests');
export const approveRequest = (requestId, data) => api.patch(`/requests/${requestId}/approve`, data);
export const authorize = (requestId, data) => api.patch(`/requests/${requestId}/authorize`, data);
export const assign = (requestId, storekeeperId) => api.patch(`/requests/${requestId}/assign`, { storekeeperId });
export const getPropertyAdminQueue = () => api.get('/requests/property-admin-queue');

export const requestService = {
  createRequest,
  getMyRequests,
  getHeadRequests,
  getRequest,
  getPendingRequests,
  approveRequest
  ,authorize
  ,assign
  ,getPropertyAdminQueue
};

export default requestService;
