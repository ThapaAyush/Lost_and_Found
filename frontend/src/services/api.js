import axios from 'axios';

const DEFAULT_API_URL = import.meta.env.PROD
  ? 'https://lost-and-found-backend-07xa.onrender.com/api'
  : '/api';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || DEFAULT_API_URL,
  timeout: 20000,
  withCredentials: true, // Crucial for HTTP-only cookie exchange
  headers: {
    'X-Requested-With': 'XMLHttpRequest',
  },
});

// Request interceptor to attach Bearer token if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for consistent error extraction
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isTimeoutOrNetwork =
      error.code === 'ECONNABORTED' ||
      error.code === 'ERR_NETWORK' ||
      (!error.response && error.message);

    const friendlyNetworkMessage =
      'Unable to reach the backend server (connection timed out or server offline). Please verify the backend service and MongoDB connection.';

    const customError = {
      message:
        error.response?.data?.message ||
        error.response?.data?.errors?.join(', ') ||
        (isTimeoutOrNetwork ? friendlyNetworkMessage : error.message) ||
        'An unexpected network error occurred',
      status: error.response?.status,
      data: error.response?.data,
    };
    return Promise.reject(customError);
  }
);

// Auth Endpoints
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  signup: (data) => api.post('/auth/signup', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me', { timeout: 6000 }),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

// User Profile Endpoints
export const userAPI = {
  getProfile: () => api.get('/users/me'),
  updateProfile: (formData) => api.patch('/users/me', formData),
  removeAvatar: () => api.delete('/users/me/avatar'),
  changePassword: (data) => api.post('/users/change-password', data),
  getStats: () => api.get('/users/stats'),
};

// Items & Reports Endpoints
export const itemAPI = {
  getItems: (params) => api.get('/items', { params }),
  getItemById: (id) => api.get(`/items/${id}`),
  createItem: (formData) =>
    api.post('/items', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateItem: (id, formData) =>
    api.patch(`/items/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateItemStatus: (id, data) => api.patch(`/items/${id}/status`, data),
  deleteItem: (id) => api.delete(`/items/${id}`),
  getMyItems: (params) => api.get('/items/mine', { params }),
  getItemMatches: (id) => api.get(`/items/${id}/matches`),
  submitClaim: (id, formData) =>
    api.post(`/items/${id}/claims`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// Smart Matching Endpoints
export const matchAPI = {
  getMatches: (params) => api.get('/matches', { params }),
  getCommunityMatches: (params) => api.get('/matches/community', { params }),
};

// Claims Endpoints
export const claimAPI = {
  getMyClaims: () => api.get('/claims/mine'),
  getClaimById: (id) => api.get(`/claims/${id}`),
  updateClaimStatus: (id, data) => api.patch(`/claims/${id}`, data),
};

// Notifications Endpoints
export const notificationAPI = {
  getNotifications: (params) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/read-all'),
};

// Contact Requests & Conversations
export const conversationAPI = {
  getConversations: () => api.get('/conversations'),
  createOrGetConversation: (data) => api.post('/conversations', data),
  getConversationById: (id) => api.get(`/conversations/${id}`),
  sendMessage: (id, data) => api.post(`/conversations/${id}/messages`, data),
  updateStatus: (id, data) => api.patch(`/conversations/${id}/status`, data),
};

// Abuse Reports
export const reportAPI = {
  submitReport: (data) => api.post('/reports', data),
};

// Administration Endpoints
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params) => api.get('/admin/users', { params }),
  createUser: (data) => api.post('/admin/users', data),
  updateUserStatus: (id, data) => api.patch(`/admin/users/${id}/status`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getItems: (params) => api.get('/admin/items', { params }),
  moderateItem: (id, data) => api.patch(`/admin/items/${id}/moderate`, data),
  deleteItem: (id) => api.delete(`/items/${id}`),
  getClaims: (params) => api.get('/admin/claims', { params }),
  getAbuseReports: (params) => api.get('/admin/abuse-reports', { params }),
  resolveAbuseReport: (id, data) => api.patch(`/admin/abuse-reports/${id}`, data),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
};

export default api;
