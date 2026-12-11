import api from './api';

const transactionService = {
  record: (data) => api.post('/transactions', data),
  list: (params) => api.get('/transactions', { params }),
  history: (itemId) => api.get(`/transactions/${itemId}`),
};

export default transactionService;
