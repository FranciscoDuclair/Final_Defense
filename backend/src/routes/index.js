const express = require('express');
const router = express.Router();

// Import all route modules
console.log('Importing route modules...');
const authRoutes = require('./auth');
console.log('Auth routes imported:', typeof authRoutes);
const userRoutes = require('./users');
console.log('User routes imported:', typeof userRoutes);
const studentRoutes = require('./students');
console.log('Student routes imported:', typeof studentRoutes);
const parentRoutes = require('./parents');
console.log('Parent routes imported:', typeof parentRoutes);
const verificationRoutes = require('./verification');
console.log('Verification routes imported:', typeof verificationRoutes);
const notificationRoutes = require('./notifications');
console.log('Notification routes imported:', typeof notificationRoutes);
const studyGroupRoutes = require('./studyGroups');
console.log('Study group routes imported:', typeof studyGroupRoutes);
const libraryRoutes = require('./library');
console.log('Library routes imported:', typeof libraryRoutes);
const dashboardRoutes = require('./dashboard');
console.log('Dashboard routes imported:', typeof dashboardRoutes);
console.log('All route modules imported successfully');

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Smart School System API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API documentation endpoint
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Smart School System API',
    version: '1.0.0',
    endpoints: {
      auth: {
        base: '/api/auth',
        routes: [
          'POST /login - User authentication',
          'POST /register - User registration',
          'GET /me - Get current user profile',
          'POST /refresh - Refresh JWT token',
          'POST /logout - User logout'
        ]
      },
      users: {
        base: '/api/users',
        routes: [
          'GET / - Get all users (Admin/Staff)',
          'GET /:id - Get user by ID',
          'POST / - Create new user (Admin/Staff)',
          'PUT /:id - Update user',
          'DELETE /:id - Delete user (Admin/Staff)',
          'PUT /:id/password - Change password',
          'PUT /:id/status - Toggle user status',
          'GET /:id/activity - Get user activity',
          'GET /stats - Get user statistics'
        ]
      },
      students: {
        base: '/api/students',
        routes: [
          'GET / - Get all students (Admin/Staff/Teacher)',
          'GET /:id - Get student by ID',
          'POST / - Create new student (Admin/Staff)',
          'PUT /:id - Update student (Admin/Staff)',
          'DELETE /:id - Delete student (Admin/Staff)',
          'POST /:id/parents - Add parent to student',
          'DELETE /:id/parents/:parentId - Remove parent from student',
          'GET /:id/verification-history - Get verification history',
          'GET /:id/study-groups - Get student study groups',
          'GET /stats - Get student statistics'
        ]
      },
      parents: {
        base: '/api/parents',
        routes: [
          'GET / - Get all parents (Admin/Staff)',
          'GET /:id - Get parent by ID',
          'POST / - Create new parent (Admin/Staff)',
          'PUT /:id - Update parent',
          'DELETE /:id - Delete parent (Admin/Staff)',
          'PUT /:id/notification-preferences - Update preferences',
          'POST /:id/fcm-token - Update FCM token',
          'GET /:id/notifications - Get notification history',
          'GET /:id/students - Get associated students',
          'GET /stats - Get parent statistics'
        ]
      },
      verification: {
        base: '/api/verification',
        routes: [
          'POST /face - Face recognition verification (UC7)',
          'POST /qr - QR code verification (UC7)',
          'POST /bulk - Bulk student verification',
          'GET /history/:studentId - Get verification history',
          'GET /stats - Get verification statistics'
        ]
      },
      notifications: {
        base: '/api/notifications',
        routes: [
          'POST / - Create and send notification (UC4)',
          'GET / - Get notifications with filtering',
          'GET /:id - Get specific notification',
          'PUT /:id - Update notification',
          'DELETE /:id - Delete notification',
          'POST /:id/send - Manually send notification',
          'GET /stats - Get notification statistics'
        ]
      },
      studyGroups: {
        base: '/api/study-groups',
        routes: [
          'POST / - Create study group (UC8)',
          'GET / - Get study groups with filtering',
          'GET /:id - Get specific study group',
          'PUT /:id - Update study group',
          'DELETE /:id - Delete study group',
          'POST /:id/join - Join study group',
          'POST /:id/leave - Leave study group',
          'GET /:id/members - Get group members',
          'POST /:id/messages - Send message',
          'GET /:id/messages - Get group messages',
          'PUT /:id/messages/:messageId - Edit message',
          'DELETE /:id/messages/:messageId - Delete message'
        ]
      },
      library: {
        base: '/api/library',
        routes: [
          'POST / - Upload library item',
          'GET / - Get library items with filtering',
          'GET /:id - Get specific library item',
          'PUT /:id - Update library item',
          'DELETE /:id - Delete library item',
          'POST /:id/download - Download item',
          'GET /categories - Get available categories',
          'GET /subjects - Get available subjects',
          'GET /stats - Get library statistics'
        ]
      },
      dashboard: {
        base: '/api/dashboard',
        routes: [
          'GET /overview - Get role-based dashboard overview',
          'GET /verification-stats - Get verification statistics',
          'GET /notification-stats - Get notification statistics',
          'GET /study-group-stats - Get study group statistics',
          'GET /library-stats - Get library statistics'
        ]
      }
    },
    authentication: 'JWT Bearer Token required for protected routes',
    roleBasedAccess: 'Routes are protected based on user roles',
    documentation: 'See individual route descriptions for detailed usage'
  });
});

// Register all route modules
console.log('Mounting auth routes...');
router.use('/auth', authRoutes);
console.log('Mounting user routes...');
router.use('/users', userRoutes);
console.log('Mounting student routes...');
router.use('/students', studentRoutes);
console.log('Mounting parent routes...');
router.use('/parents', parentRoutes);
console.log('Mounting verification routes...');
router.use('/verification', verificationRoutes);
console.log('Mounting notification routes...');
router.use('/notifications', notificationRoutes);
console.log('Mounting study group routes...');
router.use('/study-groups', studyGroupRoutes);
console.log('Mounting library routes...');
router.use('/library', libraryRoutes);
console.log('Mounting dashboard routes...');
router.use('/dashboard', dashboardRoutes);
console.log('All routes mounted successfully');

// 404 handler for undefined routes
router.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    requestedUrl: req.originalUrl,
    availableEndpoints: '/api'
  });
});

module.exports = router;
