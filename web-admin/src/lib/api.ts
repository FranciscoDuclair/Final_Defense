import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API endpoints
export const endpoints = {
  auth: {
    login: '/api/auth/login',
    register: '/api/auth/register',
    me: '/api/auth/me',
    refresh: '/api/auth/refresh',
    logout: '/api/auth/logout',
  },
  users: {
    list: '/api/users',
    create: '/api/users',
    update: (id: string) => `/api/users/${id}`,
    delete: (id: string) => `/api/users/${id}`,
    stats: '/api/users/stats',
  },
  students: {
    list: '/api/students',
    create: '/api/students',
    update: (id: string) => `/api/students/${id}`,
    delete: (id: string) => `/api/students/${id}`,
    stats: '/api/students/stats',
  },
  parents: {
    list: '/api/parents',
    create: '/api/parents',
    update: (id: string) => `/api/parents/${id}`,
    delete: (id: string) => `/api/parents/${id}`,
    stats: '/api/parents/stats',
  },
  notifications: {
    list: '/api/notifications',
    create: '/api/notifications',
    update: (id: string) => `/api/notifications/${id}`,
    delete: (id: string) => `/api/notifications/${id}`,
    send: (id: string) => `/api/notifications/${id}/send`,
    stats: '/api/notifications/stats',
  },
  studyGroups: {
    list: '/api/study-groups',
    create: '/api/study-groups',
    update: (id: string) => `/api/study-groups/${id}`,
    delete: (id: string) => `/api/study-groups/${id}`,
    join: (id: string) => `/api/study-groups/${id}/join`,
    leave: (id: string) => `/api/study-groups/${id}/leave`,
    messages: (id: string) => `/api/study-groups/${id}/messages`,
  },
  library: {
    list: '/api/library',
    create: '/api/library',
    update: (id: string) => `/api/library/${id}`,
    delete: (id: string) => `/api/library/${id}`,
    download: (id: string) => `/api/library/${id}/download`,
    categories: '/api/library/categories',
    subjects: '/api/library/subjects',
    stats: '/api/library/stats',
  },
  verification: {
    face: '/api/verification/face',
    qr: '/api/verification/qr',
    bulk: '/api/verification/bulk',
    history: (studentId: string) => `/api/verification/history/${studentId}`,
    stats: '/api/verification/stats',
  },
  dashboard: {
    overview: '/api/dashboard/overview',
    verificationStats: '/api/dashboard/verification-stats',
    notificationStats: '/api/dashboard/notification-stats',
    studyGroupStats: '/api/dashboard/study-group-stats',
    libraryStats: '/api/dashboard/library-stats',
  },
};

export default api;
