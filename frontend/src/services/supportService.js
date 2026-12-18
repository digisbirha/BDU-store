import api from './api';

const supportService = {
  getChannels: () => api.get('/support/config'),
  getAdminChannels: () => api.get('/support/config/admin'),
  updateChannels: (config) => api.put('/support/config', config),
  testChannel: (channel) => api.post('/support/config/test', { channel }),
  testAfroMessageSms: () => api.post('/support/sms/test'),
  createTicket: (ticket) => api.post('/support/tickets', ticket),
};

export default supportService;
