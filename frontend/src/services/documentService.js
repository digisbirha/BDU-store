import api from './api';

export const documentService = {
  uploadDocument: (formData) => 
    api.post('/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  getDocuments: (referenceId, referenceModel) =>
    api.get('/documents', { params: { referenceId, referenceModel } })
  ,generateIssueDocument: (transactionId) => api.post('/documents/generate', { transactionId })
  ,getMyDocuments: () => api.get('/documents/mine')
  ,downloadDocument: (documentId) => api.get(`/documents/${documentId}/download`, { responseType: 'blob' })
};

export default documentService;
