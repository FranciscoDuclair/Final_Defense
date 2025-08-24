const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireRole, requirePermission } = require('../middleware/auth');
const { Parent, Student, Notification, FCMToken } = require('../models');
const { Op } = require('sequelize');

const router = express.Router();

// Validation middleware
const validateParent = [
  body('firstName').notEmpty().withMessage('First name is required'),
  body('lastName').notEmpty().withMessage('Last name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('phoneNumber').notEmpty().withMessage('Phone number is required'),
  body('relationship').isIn(['Father', 'Mother', 'Guardian', 'Other']).withMessage('Valid relationship is required')
];

const validateParentUpdate = [
  body('firstName').optional().notEmpty().withMessage('First name cannot be empty'),
  body('lastName').optional().notEmpty().withMessage('Last name cannot be empty'),
  body('email').optional().isEmail().withMessage('Valid email is required'),
  body('phoneNumber').optional().notEmpty().withMessage('Phone number cannot be empty'),
  body('relationship').optional().isIn(['Father', 'Mother', 'Guardian', 'Other']).withMessage('Valid relationship is required')
];

// @route   GET /api/parents
// @desc    Get all parents with filtering and pagination
// @access  Private (Admin, Staff)
router.get('/', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  async (req, res) => {
    try {
      const {
        page = 1,
        limit = 20,
        relationship,
        search,
        isActive,
        hasStudents
      } = req.query;

      // Build query conditions
      const whereClause = {};
      
      if (relationship) whereClause.relationship = relationship;
      if (isActive !== undefined) whereClause.isActive = isActive === 'true';
      
      if (search) {
        whereClause.$or = [
          { firstName: { [Op.like]: `%${search}%` } },
          { lastName: { [Op.like]: `%${search}%` } },
          { email: { [Op.like]: `%${search}%` } },
          { phoneNumber: { [Op.like]: `%${search}%` } }
        ];
      }

      // Get parents with pagination
      const offset = (page - 1) * limit;
      
      let queryOptions = {
        where: whereClause,
        include: [
          {
            model: Student,
            as: 'students',
            attributes: ['id', 'studentId', 'firstName', 'lastName', 'grade', 'section'],
            through: { attributes: ['isPrimary', 'relationshipNotes'] }
          }
        ],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      };

      // Filter by parents who have students if specified
      if (hasStudents === 'true') {
        queryOptions.include[0].required = true;
      } else if (hasStudents === 'false') {
        queryOptions.include[0].required = false;
        queryOptions.include[0].where = { id: null };
      }

      const { count, rows: parents } = await Parent.findAndCountAll(queryOptions);

      const totalPages = Math.ceil(count / limit);

      res.json({
        success: true,
        data: {
          parents,
          pagination: {
            currentPage: parseInt(page),
            totalPages,
            totalItems: count,
            itemsPerPage: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Get parents error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/parents/:id
// @desc    Get a specific parent by ID
// @access  Private (Admin, Staff, Self)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const parentId = parseInt(id);

    // Check if user is accessing their own parent profile or has admin privileges
    if (parentId !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this parent profile'
      });
    }

    const parent = await Parent.findOne({
      where: { id: parentId },
      include: [
        {
          model: Student,
          as: 'students',
          attributes: ['id', 'studentId', 'firstName', 'lastName', 'grade', 'section', 'profileImage'],
          through: { attributes: ['isPrimary', 'relationshipNotes'] }
        }
      ]
    });

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: 'Parent not found'
      });
    }

    res.json({
      success: true,
      data: parent
    });
  } catch (error) {
    console.error('Get parent error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   POST /api/parents
// @desc    Create a new parent
// @access  Private (Admin, Staff)
router.post('/', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  validateParent,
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
        firstName,
        lastName,
        email,
        phoneNumber,
        relationship,
        address,
        occupation,
        emergencyContact,
        notificationPreferences,
        metadata
      } = req.body;

      // Check if email already exists
      const existingParent = await Parent.findOne({
        where: { email }
      });

      if (existingParent) {
        return res.status(400).json({
          success: false,
          message: 'Email already exists'
        });
      }

      // Create parent
      const parentData = {
        firstName,
        lastName,
        email,
        phoneNumber,
        relationship,
        address,
        occupation,
        emergencyContact: emergencyContact ? JSON.parse(emergencyContact) : null,
        notificationPreferences: notificationPreferences ? JSON.parse(notificationPreferences) : {
          email: true,
          sms: true,
          push: true,
          frequency: 'immediate'
        },
        metadata: metadata ? JSON.parse(metadata) : null
      };

      const parent = await Parent.create(parentData);

      // Get created parent with associations
      const parentWithAssociations = await Parent.findOne({
        where: { id: parent.id },
        include: [
          {
            model: Student,
            as: 'students',
            attributes: ['id', 'studentId', 'firstName', 'lastName', 'grade', 'section'],
            through: { attributes: ['isPrimary', 'relationshipNotes'] }
          }
        ]
      });

      res.status(201).json({
        success: true,
        message: 'Parent created successfully',
        data: parentWithAssociations
      });
    } catch (error) {
      console.error('Create parent error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   PUT /api/parents/:id
// @desc    Update a parent
// @access  Private (Admin, Staff, Self)
router.put('/:id', 
  authenticateToken, 
  validateParentUpdate,
  async (req, res) => {
    try {
      const { id } = req.params;
      const parentId = parseInt(id);
      const updateData = req.body;

      // Check if user is updating their own profile or has admin privileges
      if (parentId !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this parent'
        });
      }

      // Check validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const parent = await Parent.findByPk(parentId);
      if (!parent) {
        return res.status(404).json({
          success: false,
          message: 'Parent not found'
        });
      }

      // Parse JSON fields
      if (updateData.emergencyContact) {
        updateData.emergencyContact = JSON.parse(updateData.emergencyContact);
      }
      if (updateData.notificationPreferences) {
        updateData.notificationPreferences = JSON.parse(updateData.notificationPreferences);
      }
      if (updateData.metadata) {
        updateData.metadata = JSON.parse(updateData.metadata);
      }

      // Update parent
      await parent.update(updateData);

      // Get updated parent with associations
      const updatedParent = await Parent.findOne({
        where: { id: parentId },
        include: [
          {
            model: Student,
            as: 'students',
            attributes: ['id', 'studentId', 'firstName', 'lastName', 'grade', 'section'],
            through: { attributes: ['isPrimary', 'relationshipNotes'] }
          }
        ]
      });

      res.json({
        success: true,
        message: 'Parent updated successfully',
        data: updatedParent
      });
    } catch (error) {
      console.error('Update parent error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   DELETE /api/parents/:id
// @desc    Delete a parent (soft delete)
// @access  Private (Admin, Staff)
router.delete('/:id', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  async (req, res) => {
    try {
      const { id } = req.params;
      const parentId = parseInt(id);

      const parent = await Parent.findByPk(parentId);
      if (!parent) {
        return res.status(404).json({
          success: false,
          message: 'Parent not found'
        });
      }

      // Check if parent has associated students
      const associatedStudents = await parent.countStudents();
      if (associatedStudents > 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete parent with associated students'
        });
      }

      // Soft delete
      parent.isActive = false;
      await parent.save();

      res.json({
        success: true,
        message: 'Parent deleted successfully'
      });
    } catch (error) {
      console.error('Delete parent error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   PUT /api/parents/:id/notification-preferences
// @desc    Update parent notification preferences
// @access  Private (Admin, Staff, Self)
router.put('/:id/notification-preferences', 
  authenticateToken, 
  [
    body('email').optional().isBoolean().withMessage('Email preference must be boolean'),
    body('sms').optional().isBoolean().withMessage('SMS preference must be boolean'),
    body('push').optional().isBoolean().withMessage('Push preference must be boolean'),
    body('frequency').optional().isIn(['immediate', 'daily', 'weekly']).withMessage('Invalid frequency')
  ],
  async (req, res) => {
    try {
      const { id } = req.params;
      const parentId = parseInt(id);
      const updateData = req.body;

      // Check if user is updating their own preferences or has admin privileges
      if (parentId !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this parent\'s notification preferences'
        });
      }

      // Check validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const parent = await Parent.findByPk(parentId);
      if (!parent) {
        return res.status(404).json({
          success: false,
          message: 'Parent not found'
        });
      }

      // Update notification preferences
      const currentPreferences = parent.notificationPreferences || {};
      const updatedPreferences = { ...currentPreferences, ...updateData };
      
      await parent.update({
        notificationPreferences: updatedPreferences
      });

      res.json({
        success: true,
        message: 'Notification preferences updated successfully',
        data: { notificationPreferences: updatedPreferences }
      });
    } catch (error) {
      console.error('Update notification preferences error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   POST /api/parents/:id/fcm-token
// @desc    Update parent FCM token for push notifications
// @access  Private (Admin, Staff, Self)
router.post('/:id/fcm-token', 
  authenticateToken, 
  [
    body('token').notEmpty().withMessage('FCM token is required'),
    body('deviceType').optional().isIn(['android', 'ios', 'web']).withMessage('Invalid device type'),
    body('deviceId').optional().notEmpty().withMessage('Device ID is required')
  ],
  async (req, res) => {
    try {
      const { id } = req.params;
      const parentId = parseInt(id);
      const { token, deviceType = 'web', deviceId } = req.body;

      // Check if user is updating their own FCM token or has admin privileges
      if (parentId !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this parent\'s FCM token'
        });
      }

      // Check validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const parent = await Parent.findByPk(parentId);
      if (!parent) {
        return res.status(404).json({
          success: false,
          message: 'Parent not found'
        });
      }

      // Update or create FCM token
      const [fcmToken, created] = await FCMToken.findOrCreate({
        where: {
          userId: parentId,
          deviceId,
          deviceType
        },
        defaults: {
          token,
          deviceType,
          deviceId,
          isActive: true
        }
      });

      if (!created) {
        // Update existing token
        await fcmToken.update({
          token,
          isActive: true,
          lastUsedAt: new Date()
        });
      }

      // Update parent's FCM token
      await parent.update({
        fcmToken: token,
        lastNotificationAt: new Date()
      });

      res.json({
        success: true,
        message: 'FCM token updated successfully',
        data: { fcmToken: token }
      });
    } catch (error) {
      console.error('Update FCM token error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/parents/:id/notifications
// @desc    Get parent's notification history
// @access  Private (Admin, Staff, Self)
router.get('/:id/notifications', 
  authenticateToken, 
  async (req, res) => {
    try {
      const { id } = req.params;
      const parentId = parseInt(id);
      const { page = 1, limit = 20, unreadOnly = false } = req.query;

      // Check if user is accessing their own notifications or has admin privileges
      if (parentId !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to access this parent\'s notifications'
        });
      }

      const parent = await Parent.findByPk(parentId);
      if (!parent) {
        return res.status(404).json({
          success: false,
          message: 'Parent not found'
        });
      }

      const offset = (page - 1) * limit;

      // Build where clause for notifications
      const whereClause = {
        targetIds: {
          [Op.contains]: [parentId]
        },
        isActive: true
      };

      if (unreadOnly === 'true') {
        whereClause.readCount = {
          [Op.lt]: 1
        };
      }

      const { count, rows: notifications } = await Notification.findAndCountAll({
        where: whereClause,
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      const totalPages = Math.ceil(count / limit);

      res.json({
        success: true,
        data: {
          parent: {
            id: parent.id,
            firstName: parent.firstName,
            lastName: parent.lastName,
            email: parent.email
          },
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
      console.error('Get parent notifications error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/parents/:id/students
// @desc    Get parent's associated students
// @access  Private (Admin, Staff, Self)
router.get('/:id/students', 
  authenticateToken, 
  async (req, res) => {
    try {
      const { id } = req.params;
      const parentId = parseInt(id);

      // Check if user is accessing their own students or has admin privileges
      if (parentId !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to access this parent\'s students'
        });
      }

      const parent = await Parent.findByPk(parentId);
      if (!parent) {
        return res.status(404).json({
          success: false,
          message: 'Parent not found'
        });
      }

      const students = await Student.findAll({
        include: [
          {
            model: Parent,
            as: 'parents',
            where: { id: parentId },
            attributes: [],
            through: { attributes: ['isPrimary', 'relationshipNotes'] }
          }
        ],
        where: { isActive: true }
      });

      res.json({
        success: true,
        data: students
      });
    } catch (error) {
      console.error('Get parent students error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/parents/stats
// @desc    Get parent statistics
// @access  Private (Admin, Staff)
router.get('/stats', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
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

      // Get parent statistics
      const totalParents = await Parent.count();
      const activeParents = await Parent.count({ where: { isActive: true } });
      const newParents = await Parent.count({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        }
      });

      // Get relationship breakdown
      const relationshipBreakdown = await Parent.findAll({
        where: { isActive: true },
        attributes: [
          'relationship',
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: ['relationship']
      });

      // Get parents with FCM tokens
      const parentsWithFCM = await Parent.count({
        where: {
          isActive: true,
          fcmToken: {
            [Op.ne]: null
          }
        }
      });

      // Get notification preferences breakdown
      const notificationPreferencesBreakdown = await Parent.findAll({
        where: { 
          isActive: true,
          notificationPreferences: {
            [Op.ne]: null
          }
        },
        attributes: [
          [Op.fn('JSON_EXTRACT', Op.col('notificationPreferences'), '$.frequency'), 'frequency'],
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: [Op.fn('JSON_EXTRACT', Op.col('notificationPreferences'), '$.frequency')]
      });

      // Get daily registration trends
      const registrationTrends = await Parent.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        },
        attributes: [
          [Op.fn('DATE', Op.col('createdAt')), 'date'],
          [Op.fn('COUNT', Op.col('id')), 'registrationCount']
        ],
        group: [Op.fn('DATE', Op.col('createdAt'))],
        order: [[Op.fn('DATE', Op.col('createdAt')), 'ASC']]
      });

      res.json({
        success: true,
        data: {
          period,
          startDate,
          endDate,
          totalParents,
          activeParents,
          newParents,
          parentsWithFCM,
          relationshipBreakdown,
          notificationPreferencesBreakdown,
          registrationTrends
        }
      });
    } catch (error) {
      console.error('Get parent stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

module.exports = router;
