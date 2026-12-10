import axios from 'axios';

const DEFAULT_API_URL = import.meta.env.PROD
  ? 'https://lost-and-found-backend-07xa.onrender.com/api'
  : '/api';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || DEFAULT_API_URL,
  timeout: 20000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach Bearer token if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token') || localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isTimeoutOrNetwork =
      error.code === 'ECONNABORTED' ||
      error.code === 'ERR_NETWORK' ||
      (!error.response && error.message);

    const friendlyNetworkMessage =
      'Unable to reach the backend server (connection timed out or server offline). Please verify the backend service and MongoDB connection.';

    const customMessage =
      error.response?.data?.message ||
      (error.response?.data?.errors && error.response.data.errors[0]?.msg) ||
      (isTimeoutOrNetwork ? friendlyNetworkMessage : error.message) ||
      'An unexpected error occurred.';
    const wrappedError = new Error(customMessage);
    wrappedError.status = error.response?.status;
    return Promise.reject(wrappedError);
  }
);

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  getMe: () => api.get('/auth/me', { timeout: 6000 }),
  logout: () => api.post('/auth/logout'),
};

export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params) => api.get('/admin/users', { params }),
  getUserPosts: (id) => api.get(`/admin/users/${id}/posts`),
  createUser: (data) => api.post('/admin/users', data),
  updateUserStatus: (id, data) => api.patch(`/admin/users/${id}/status`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getItems: (params) => api.get('/admin/items', { params }),
  moderateItem: (id, data) => api.patch(`/admin/items/${id}/moderate`, data),
  deleteItem: (id) => api.delete(`/items/${id}`),
  deleteAllItems: (data = {}) => api.delete('/admin/items', { data }),
  getClaims: (params) => api.get('/admin/claims', { params }),
  getAbuseReports: (params) => api.get('/admin/abuse-reports', { params }),
  resolveAbuseReport: (id, data) => api.patch(`/admin/abuse-reports/${id}`, data),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
};

export default api;

