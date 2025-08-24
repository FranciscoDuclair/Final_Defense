const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireRole, requirePermission } = require('../middleware/auth');
const { Notification, User, Student, Parent, FCMToken } = require('../models');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const admin = require('firebase-admin');

const router = express.Router();

// FCM Notification Helper Function
const sendFCMNotification = async (tokens, notification, data = {}) => {
  try {
    if (!admin.apps.length) {
      console.log('Firebase Admin SDK not initialized');
      return { success: false, message: 'Firebase Admin SDK not initialized' };
    }

    const message = {
      notification: {
        title: notification.title,
        body: notification.message,
        imageUrl: notification.imageUrl || null
      },
      data: {
        ...data,
        notificationId: notification.id.toString(),
        type: notification.type,
        priority: notification.priority
      },
      tokens: tokens
    };

    const response = await admin.messaging().sendMulticast(message);
    
    return {
      success: true,
      successCount: response.successCount,
      failureCount: response.failureCount,
      responses: response.responses
    };
  } catch (error) {
    console.error('FCM notification error:', error);
    return { success: false, message: error.message };
  }
};

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/notifications');
    // Create directory if it doesn't exist
    fs.mkdir(uploadPath, { recursive: true }).then(() => {
      cb(null, uploadPath);
    }).catch(err => cb(err));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB default
    files: 5 // Maximum 5 files per notification
  },
  fileFilter: (req, file, cb) => {
    // Allow common file types
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain', 'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images, PDFs, and Office documents are allowed.'));
    }
  }
});

// Validation middleware
const validateNotification = [
  body('title').notEmpty().withMessage('Title is required'),
  body('message').notEmpty().withMessage('Message is required'),
  body('type').isIn(['General', 'Academic', 'Attendance', 'Behavior', 'Emergency', 'Library', 'StudyGroup'])
    .withMessage('Invalid notification type'),
  body('priority').isIn(['Low', 'Normal', 'High', 'Urgent'])
    .withMessage('Invalid priority level'),
  body('targetType').isIn(['All', 'Role', 'Grade', 'Section', 'StudyGroup', 'Individual'])
    .withMessage('Invalid target type'),
  body('targetIds').optional().isArray().withMessage('Target IDs must be an array'),
  body('scheduledAt').optional().isISO8601().withMessage('Invalid scheduled date')
];

// @route   POST /api/notifications
// @desc    Create and send a new notification
// @access  Private (Director, Staff, Admin, Teacher)
router.post('/', 
  authenticateToken, 
  requireRole(['Director', 'Staff', 'Admin', 'Teacher']),
  upload.array('attachments', 5),
  validateNotification,
  async (req, res) => {
    try {
      // Check validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const {
        title,
        message,
        type,
        priority,
        targetType,
        targetIds,
        scheduledAt,
        metadata
      } = req.body;

      const senderId = req.user.id;

      // Process file attachments
      const attachments = [];
      if (req.files && req.files.length > 0) {
        for (const file of req.files) {
          attachments.push({
            filename: file.filename,
            originalName: file.originalname,
            mimeType: file.mimetype,
            size: file.size,
            url: `/uploads/notifications/${file.filename}`,
            uploadedAt: new Date()
          });
        }
      }

      // Create notification
      const notification = await Notification.create({
        title,
        message,
        type,
        priority,
        senderId,
        targetType,
        targetIds: targetIds ? JSON.parse(targetIds) : null,
        attachments: attachments.length > 0 ? attachments : null,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        metadata: metadata ? JSON.parse(metadata) : null
      });

      // If not scheduled, send immediately
      if (!scheduledAt) {
        await sendNotification(notification);
      }

      res.status(201).json({
        success: true,
        message: 'Notification created successfully',
        data: {
          id: notification.id,
          title: notification.title,
          type: notification.type,
          priority: notification.priority,
          targetType: notification.targetType,
          scheduledAt: notification.scheduledAt,
          deliveryStatus: notification.deliveryStatus,
          attachments: notification.attachments
        }
      });
    } catch (error) {
      console.error('Create notification error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/notifications
// @desc    Get notifications with filtering and pagination
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      type,
      priority,
      targetType,
      deliveryStatus,
      startDate,
      endDate,
      search
    } = req.query;

    // Build query conditions
    const whereClause = {};
    
    if (type) whereClause.type = type;
    if (priority) whereClause.priority = priority;
    if (targetType) whereClause.targetType = targetType;
    if (deliveryStatus) whereClause.deliveryStatus = deliveryStatus;
    
    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) whereClause.createdAt.$gte = new Date(startDate);
      if (endDate) whereClause.createdAt.$lte = new Date(endDate);
    }

    if (search) {
      whereClause.$or = [
        { title: { $like: `%${search}%` } },
        { message: { $like: `%${search}%` } }
      ];
    }

    // Get notifications with pagination
    const offset = (page - 1) * limit;
    
    const { count, rows: notifications } = await Notification.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'firstName', 'lastName', 'username']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    const totalPages = Math.ceil(count / limit);

    res.json({
      success: true,
      data: {
        notifications,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   GET /api/notifications/:id
// @desc    Get a specific notification by ID
// @access  Private
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findOne({
      where: { id },
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'firstName', 'lastName', 'username']
        }
      ]
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.json({
      success: true,
      data: notification
    });
  } catch (error) {
    console.error('Get notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   PUT /api/notifications/:id
// @desc    Update a notification
// @access  Private (Director, Staff, Admin)
router.put('/:id', 
  authenticateToken, 
  requireRole(['Director', 'Staff', 'Admin']),
  async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const notification = await Notification.findByPk(id);
      if (!notification) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      // Only allow updates if notification hasn't been sent
      if (notification.deliveryStatus === 'Sent') {
        return res.status(400).json({
          success: false,
          message: 'Cannot update sent notifications'
        });
      }

      await notification.update(updateData);

      res.json({
        success: true,
        message: 'Notification updated successfully',
        data: notification
      });
    } catch (error) {
      console.error('Update notification error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   DELETE /api/notifications/:id
// @desc    Delete a notification
// @access  Private (Director, Staff, Admin)
router.delete('/:id', 
  authenticateToken, 
  requireRole(['Director', 'Staff', 'Admin']),
  async (req, res) => {
    try {
      const { id } = req.params;

      const notification = await Notification.findByPk(id);
      if (!notification) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      // Only allow deletion if notification hasn't been sent
      if (notification.deliveryStatus === 'Sent') {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete sent notifications'
        });
      }

      // Delete associated files
      if (notification.attachments) {
        for (const attachment of notification.attachments) {
          try {
            const filePath = path.join(__dirname, '../../uploads/notifications', attachment.filename);
            await fs.unlink(filePath);
          } catch (fileError) {
            console.warn(`Failed to delete file: ${attachment.filename}`, fileError);
          }
        }
      }

      await notification.destroy();

      res.json({
        success: true,
        message: 'Notification deleted successfully'
      });
    } catch (error) {
      console.error('Delete notification error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   POST /api/notifications/:id/send
// @desc    Manually send a scheduled notification
// @access  Private (Director, Staff, Admin)
router.post('/:id/send', 
  authenticateToken, 
  requireRole(['Director', 'Staff', 'Admin']),
  async (req, res) => {
    try {
      const { id } = req.params;

      const notification = await Notification.findByPk(id);
      if (!notification) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      if (notification.deliveryStatus === 'Sent') {
        return res.status(400).json({
          success: false,
          message: 'Notification already sent'
        });
      }

      await sendNotification(notification);

      res.json({
        success: true,
        message: 'Notification sent successfully',
        data: {
          id: notification.id,
          deliveryStatus: notification.deliveryStatus,
          sentAt: notification.sentAt
        }
      });
    } catch (error) {
      console.error('Send notification error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/notifications/stats
// @desc    Get notification statistics
// @access  Private (Director, Staff, Admin)
router.get('/stats', 
  authenticateToken, 
  requireRole(['Director', 'Staff', 'Admin']),
  async (req, res) => {
    try {
      const { period = 'month' } = req.query;
      
      let startDate = new Date();
      let endDate = new Date();
      
      switch (period) {
        case 'today':
          startDate.setHours(0, 0, 0, 0);
          break;
        case 'week':
          startDate.setDate(startDate.getDate() - 7);
          break;
        case 'month':
          startDate.setMonth(startDate.getMonth() - 1);
          break;
        case 'year':
          startDate.setFullYear(startDate.getFullYear() - 1);
          break;
        default:
          startDate.setMonth(startDate.getMonth() - 1);
      }

      // Get notification statistics
      const totalNotifications = await Notification.count({
        where: {
          createdAt: {
            $gte: startDate,
            $lte: endDate
          }
        }
      });

      const sentNotifications = await Notification.count({
        where: {
          deliveryStatus: 'Sent',
          createdAt: {
            $gte: startDate,
            $lte: endDate
          }
        }
      });

      const pendingNotifications = await Notification.count({
        where: {
          deliveryStatus: 'Pending',
          createdAt: {
            $gte: startDate,
            $lte: endDate
          }
        }
      });

      const failedNotifications = await Notification.count({
        where: {
          deliveryStatus: 'Failed',
          createdAt: {
            $gte: startDate,
            $lte: endDate
          }
        }
      });

      const typeStats = await Notification.findAll({
        where: {
          createdAt: {
            $gte: startDate,
            $lte: endDate
          }
        },
        attributes: [
          'type',
          [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
        ],
        group: ['type']
      });

      const priorityStats = await Notification.findAll({
        where: {
          createdAt: {
            $gte: startDate,
            $lte: endDate
          }
        },
        attributes: [
          'priority',
          [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
        ],
        group: ['priority']
      });

      res.json({
        success: true,
        data: {
          period,
          startDate,
          endDate,
          totalNotifications,
          sentNotifications,
          pendingNotifications,
          failedNotifications,
          deliveryRate: totalNotifications > 0 ? 
            ((sentNotifications / totalNotifications) * 100).toFixed(2) : 0,
          typeBreakdown: typeStats,
          priorityBreakdown: priorityStats
        }
      });
    } catch (error) {
      console.error('Get notification stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// Helper function to send notifications
async function sendNotification(notification) {
  try {
    // Update status to sending
    notification.deliveryStatus = 'Sending';
    await notification.save();

    // Get target recipients based on targetType
    const recipients = await getNotificationRecipients(notification);
    
    // Send via FCM (simulated for now)
    const fcmResponse = await sendFCMPushNotification(notification, recipients);
    
    // Update notification status
    notification.deliveryStatus = 'Sent';
    notification.sentAt = new Date();
    notification.fcmResponse = fcmResponse;
    notification.totalRecipients = recipients.length;
    await notification.save();

    return true;
  } catch (error) {
    console.error('Send notification error:', error);
    
    // Update notification status to failed
    notification.deliveryStatus = 'Failed';
    notification.fcmResponse = { error: error.message };
    await notification.save();
    
    return false;
  }
}

// Helper function to get notification recipients
async function getNotificationRecipients(notification) {
  const recipients = [];

  switch (notification.targetType) {
    case 'All':
      // Get all active users and parents
      const users = await User.findAll({ where: { isActive: true } });
      const parents = await Parent.findAll({ where: { isActive: true } });
      recipients.push(...users, ...parents);
      break;

    case 'Role':
      if (notification.targetIds && notification.targetIds.length > 0) {
        const users = await User.findAll({
          where: {
            roleId: notification.targetIds,
            isActive: true
          }
        });
        recipients.push(...users);
      }
      break;

    case 'Grade':
      if (notification.targetIds && notification.targetIds.length > 0) {
        const students = await Student.findAll({
          where: {
            grade: { $in: notification.targetIds },
            isActive: true
          }
        });
        // Get parents of these students
        for (const student of students) {
          const studentParents = await student.getParents();
          recipients.push(...studentParents);
        }
      }
      break;

    case 'Section':
      if (notification.targetIds && notification.targetIds.length > 0) {
        const students = await Student.findAll({
          where: {
            section: { $in: notification.targetIds },
            isActive: true
          }
        });
        // Get parents of these students
        for (const student of students) {
          const studentParents = await student.getParents();
          recipients.push(...studentParents);
        }
      }
      break;

    case 'Individual':
      if (notification.targetIds && notification.targetIds.length > 0) {
        const users = await User.findAll({
          where: {
            id: notification.targetIds,
            isActive: true
          }
        });
        recipients.push(...users);
      }
      break;
  }

  return recipients;
}

// Helper function to send FCM push notifications
async function sendFCMPushNotification(notification, recipients) {
  const fcmTokens = [];
  
  // Collect FCM tokens from recipients
  for (const recipient of recipients) {
    if (recipient.fcmToken) {
      fcmTokens.push(recipient.fcmToken);
    }
  }

  if (fcmTokens.length === 0) {
    return {
      successCount: 0,
      failureCount: 0,
      tokens: [],
      message: 'No FCM tokens found'
    };
  }

  try {
    // Use the FCM helper function we defined earlier
    const fcmResponse = await sendFCMNotification(fcmTokens, notification, {
      senderId: notification.senderId,
      targetType: notification.targetType,
      scheduledAt: notification.scheduledAt
    });

    return {
      ...fcmResponse,
      tokens: fcmTokens,
      messageId: `msg_${Date.now()}`,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('FCM push notification error:', error);
    return {
      successCount: 0,
      failureCount: fcmTokens.length,
      tokens: fcmTokens,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = router;
