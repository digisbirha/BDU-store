import axios from 'axios';
import { formatApiError, shouldRetryRequest } from '../utils/errorHandling.js';

const API_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  const language = localStorage.getItem('language') === 'am' ? 'am' : 'en';
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers['X-Language'] = language;

  if (!config.__retry) {
    config.__retry = 0;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const retryable = shouldRetryRequest(error);
    const config = error?.config;

    if (status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!config?.skipAuthRedirect && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    if (retryable && config && !config.__retried && config.__retry < 2) {
      config.__retried = true;
      config.__retry += 1;
      return api(config);
    }

    const formatted = formatApiError(error);
    error.userMessage = formatted;
    error.message = formatted;

    return Promise.reject(error);
  }
);

export default api;
