import api from './api.js';

const API_URL = '/backup';

export const backupService = {
  async createBackup(options = {}) {
    try {
      const response = await api.post(`${API_URL}`, {
        backupType: options.backupType || 'MANUAL',
        compressed: options.compressed ?? false,
        encrypted: options.encrypted ?? false,
        retentionDays: options.retentionDays || 30,
      });
      return response.data;
    } catch (error) {
      console.error('Error creating backup:', error);
      throw error.response?.data || error;
    }
  },

  async listBackups(filters = {}) {
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.type) params.append('type', filters.type);

      const response = await api.get(`${API_URL}?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error listing backups:', error);
      throw error.response?.data || error;
    }
  },

  async getBackupDetails(backupId) {
    try {
      const response = await api.get(`${API_URL}/${backupId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching backup details:', error);
      throw error.response?.data || error;
    }
  },

  async verifyBackup(backupId) {
    try {
      const response = await api.post(`${API_URL}/${backupId}/verify`);
      return response.data;
    } catch (error) {
      console.error('Error verifying backup:', error);
      throw error.response?.data || error;
    }
  },

  async restoreBackup(backupId, confirmPassword, targetDatabase = null) {
    try {
      const response = await api.post(`${API_URL}/${backupId}/restore`, {
        confirmPassword,
        targetDatabase,
      });
      return response.data;
    } catch (error) {
      console.error('Error restoring backup:', error);
      throw error.response?.data || error;
    }
  },

  async getRestoreHistory(backupId) {
    try {
      const response = await api.get(`${API_URL}/${backupId}/restore-history`);
      return response.data;
    } catch (error) {
      console.error('Error fetching restore history:', error);
      throw error.response?.data || error;
    }
  },

  async deleteBackup(backupId) {
    try {
      const response = await api.delete(`${API_URL}/${backupId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting backup:', error);
      throw error.response?.data || error;
    }
  },
};

export default backupService;
