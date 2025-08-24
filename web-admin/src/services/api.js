import axios from 'axios'

// Create axios instance
const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error.response?.data || error)
  }
)

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/me'),
  refreshToken: () => api.post('/auth/refresh'),
  logout: () => api.post('/auth/logout'),
}

// Users API
export const usersAPI = {
  getAll: (params) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  create: (userData) => api.post('/users', userData),
  update: (id, userData) => api.put(`/users/${id}`, userData),
  delete: (id) => api.delete(`/users/${id}`),
  changePassword: (id, passwordData) => api.put(`/users/${id}/password`, passwordData),
  toggleStatus: (id) => api.put(`/users/${id}/status`),
  getActivity: (id) => api.get(`/users/${id}/activity`),
  getStats: () => api.get('/users/stats'),
}

// Students API
export const studentsAPI = {
  getAll: (params) => api.get('/students', { params }),
  getById: (id) => api.get(`/students/${id}`),
  create: (studentData) => api.post('/students', studentData),
  update: (id, studentData) => api.put(`/students/${id}`, studentData),
  delete: (id) => api.delete(`/students/${id}`),
  addParent: (id, parentData) => api.post(`/students/${id}/parents`, parentData),
  removeParent: (id, parentId) => api.delete(`/students/${id}/parents/${parentId}`),
  getVerificationHistory: (id) => api.get(`/students/${id}/verification-history`),
  getStudyGroups: (id) => api.get(`/students/${id}/study-groups`),
  getStats: () => api.get('/students/stats'),
}

// Parents API
export const parentsAPI = {
  getAll: (params) => api.get('/parents', { params }),
  getById: (id) => api.get(`/parents/${id}`),
  create: (parentData) => api.post('/parents', parentData),
  update: (id, parentData) => api.put(`/parents/${id}`, parentData),
  delete: (id) => api.delete(`/parents/${id}`),
  updateNotificationPreferences: (id, preferences) => api.put(`/parents/${id}/notification-preferences`, preferences),
  updateFCMToken: (id, tokenData) => api.post(`/parents/${id}/fcm-token`, tokenData),
  getNotifications: (id) => api.get(`/parents/${id}/notifications`),
  getStudents: (id) => api.get(`/parents/${id}/students`),
  getStats: () => api.get('/parents/stats'),
}

// Enhanced Verification API (UC7)
export const verificationAPI = {
  // Face Recognition Verification
  faceVerification: (data) => api.post('/verification/face', data),
  
  // QR Code Verification
  qrVerification: (data) => api.post('/verification/qr', data),
  
  // General Student Verification
  verifyStudent: (data) => api.post('/verification/verify-student', data),
  
  // Bulk Verification
  bulkVerification: (data) => api.post('/verification/bulk', data),
  
  // Get Verification History
  getHistory: (studentId) => api.get(`/verification/history/${studentId}`),
  
  // Get Verification Statistics
  getStats: () => api.get('/verification/stats'),
}

// Enhanced Notifications API (UC4)
export const notificationsAPI = {
  // Create and send notification with file uploads
  create: (formData) => {
    const config = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
    return api.post('/notifications', formData, config)
  },
  
  // Get all notifications with filtering
  getAll: (params) => api.get('/notifications', { params }),
  
  // Get specific notification
  getById: (id) => api.get(`/notifications/${id}`),
  
  // Update notification
  update: (id, data) => api.put(`/notifications/${id}`, data),
  
  // Delete notification
  delete: (id) => api.delete(`/notifications/${id}`),
  
  // Manually send notification
  send: (id) => api.post(`/notifications/${id}/send`),
  
  // Get notification statistics
  getStats: () => api.get('/notifications/stats'),
}

// Enhanced Study Groups API (UC8)
export const studyGroupsAPI = {
  // Create study group
  create: (formData) => {
    const config = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
    return api.post('/study-groups', formData, config)
  },
  
  // Get all study groups with filtering
  getAll: (params) => api.get('/study-groups', { params }),
  
  // Get specific study group
  getById: (id) => api.get(`/study-groups/${id}`),
  
  // Update study group
  update: (id, data) => api.put(`/study-groups/${id}`, data),
  
  // Delete study group
  delete: (id) => api.delete(`/study-groups/${id}`),
  
  // Join study group
  join: (id, data) => api.post(`/study-groups/${id}/join`, data),
  
  // Leave study group
  leave: (id) => api.post(`/study-groups/${id}/leave`),
  
  // Get group members
  getMembers: (id) => api.get(`/study-groups/${id}/members`),
  
  // Send message to group
  sendMessage: (id, formData) => {
    const config = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
    return api.post(`/study-groups/${id}/messages`, formData, config)
  },
  
  // Get group messages
  getMessages: (id, params) => api.get(`/study-groups/${id}/messages`, { params }),
  
  // Edit message
  editMessage: (id, messageId, data) => api.put(`/study-groups/${id}/messages/${messageId}`, data),
  
  // Delete message
  deleteMessage: (id, messageId) => api.delete(`/study-groups/${id}/messages/${messageId}`),
}

// Library API
export const libraryAPI = {
  upload: (formData) => {
    const config = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
    return api.post('/library', formData, config)
  },
  getAll: (params) => api.get('/library', { params }),
  getById: (id) => api.get(`/library/${id}`),
  update: (id, data) => api.put(`/library/${id}`, data),
  delete: (id) => api.delete(`/library/${id}`),
  download: (id) => api.post(`/library/${id}/download`),
  getCategories: () => api.get('/library/categories'),
  getSubjects: () => api.get('/library/subjects'),
  getStats: () => api.get('/library/stats'),
}

// Dashboard API
export const dashboardAPI = {
  getOverview: () => api.get('/dashboard/overview'),
  getVerificationStats: () => api.get('/dashboard/verification-stats'),
  getNotificationStats: () => api.get('/dashboard/notification-stats'),
  getStudyGroupStats: () => api.get('/dashboard/study-group-stats'),
  getLibraryStats: () => api.get('/dashboard/library-stats'),
}

export default api
