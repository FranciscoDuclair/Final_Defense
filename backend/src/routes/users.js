const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireRole, requirePermission } = require('../middleware/auth');
const { User, Role, Student, Parent, VerificationLog, Notification } = require('../models');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

const router = express.Router();

// Configure multer for profile image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/profiles');
    // Create directory if it doesn't exist
    fs.mkdir(uploadPath, { recursive: true }).then(() => {
      cb(null, uploadPath);
    }).catch(err => cb(err));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed for profile pictures'));
    }
  }
});

// Validation middleware
const validateUser = [
  body('username').isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('firstName').notEmpty().withMessage('First name is required'),
  body('lastName').notEmpty().withMessage('Last name is required'),
  body('phoneNumber').optional().isMobilePhone().withMessage('Valid phone number required'),
  body('roleId').isInt().withMessage('Valid role ID is required')
];

const validateUserUpdate = [
  body('firstName').optional().notEmpty().withMessage('First name cannot be empty'),
  body('lastName').optional().notEmpty().withMessage('Last name cannot be empty'),
  body('phoneNumber').optional().isMobilePhone().withMessage('Valid phone number required'),
  body('roleId').optional().isInt().withMessage('Valid role ID is required')
];

// @route   GET /api/users
// @desc    Get all users with filtering and pagination
// @access  Private (Admin, Staff)
router.get('/', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  async (req, res) => {
    try {
      const {
        page = 1,
        limit = 20,
        role,
        search,
        isActive,
        lastLoginAfter
      } = req.query;

      // Build query conditions
      const whereClause = {};
      
      if (role) whereClause.roleId = role;
      if (isActive !== undefined) whereClause.isActive = isActive === 'true';
      if (lastLoginAfter) {
        whereClause.lastLoginAt = {
          $gte: new Date(lastLoginAfter)
        };
      }
      
      if (search) {
        whereClause.$or = [
          { username: { $like: `%${search}%` } },
          { email: { $like: `%${search}%` } },
          { firstName: { $like: `%${search}%` } },
          { lastName: { $like: `%${search}%` } }
        ];
      }

      // Get users with pagination
      const offset = (page - 1) * limit;
      
      const { count, rows: users } = await User.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Role,
            as: 'role',
            attributes: ['id', 'name', 'description']
          }
        ],
        attributes: { exclude: ['password'] },
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      const totalPages = Math.ceil(count / limit);

      res.json({
        success: true,
        data: {
          users,
          pagination: {
            currentPage: parseInt(page),
            totalPages,
            totalItems: count,
            itemsPerPage: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/users/:id
// @desc    Get a specific user by ID
// @access  Private (Admin, Staff, Self)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = parseInt(id);

    // Check if user is accessing their own profile or has admin privileges
    if (userId !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this user profile'
      });
    }

    const user = await User.findOne({
      where: { id: userId },
      include: [
        {
          model: Role,
          as: 'role',
          attributes: ['id', 'name', 'description', 'permissions']
        }
      ],
      attributes: { exclude: ['password'] }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   POST /api/users
// @desc    Create a new user
// @access  Private (Admin, Staff)
router.post('/', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  upload.single('profileImage'),
  validateUser,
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
        username,
        email,
        password,
        firstName,
        lastName,
        phoneNumber,
        roleId,
        metadata
      } = req.body;

      // Check if username or email already exists
      const existingUser = await User.findOne({
        where: {
          $or: [
            { username },
            { email }
          ]
        }
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Username or email already exists'
        });
      }

      // Verify role exists
      const role = await Role.findByPk(roleId);
      if (!role) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role ID'
        });
      }

      // Hash password if provided
      let hashedPassword = null;
      if (password) {
        hashedPassword = await bcrypt.hash(password, 12);
      }

      // Create user
      const userData = {
        username,
        email,
        password: hashedPassword,
        firstName,
        lastName,
        phoneNumber,
        roleId,
        metadata: metadata ? JSON.parse(metadata) : null
      };

      if (req.file) {
        userData.profileImage = `/uploads/profiles/${req.file.filename}`;
      }

      const user = await User.create(userData);

      // Get created user with role info
      const userWithRole = await User.findOne({
        where: { id: user.id },
        include: [
          {
            model: Role,
            as: 'role',
            attributes: ['id', 'name', 'description']
          }
        ],
        attributes: { exclude: ['password'] }
      });

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: userWithRole
      });
    } catch (error) {
      console.error('Create user error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   PUT /api/users/:id
// @desc    Update a user
// @access  Private (Admin, Staff, Self)
router.put('/:id', 
  authenticateToken, 
  upload.single('profileImage'),
  validateUserUpdate,
  async (req, res) => {
    try {
      const { id } = req.params;
      const userId = parseInt(id);
      const updateData = req.body;

      // Check if user is updating their own profile or has admin privileges
      if (userId !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this user'
        });
      }

      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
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

      // Handle profile image update
      if (req.file) {
        // Delete old profile image if exists
        if (user.profileImage) {
          try {
            const oldImagePath = path.join(__dirname, '../../uploads/profiles', path.basename(user.profileImage));
            await fs.unlink(oldImagePath);
          } catch (fileError) {
            console.warn(`Failed to delete old profile image: ${user.profileImage}`, fileError);
          }
        }
        updateData.profileImage = `/uploads/profiles/${req.file.filename}`;
      }

      // Parse JSON fields
      if (updateData.metadata) {
        updateData.metadata = JSON.parse(updateData.metadata);
      }

      // Update user
      await user.update(updateData);

      // Get updated user with role info
      const updatedUser = await User.findOne({
        where: { id: userId },
        include: [
          {
            model: Role,
            as: 'role',
            attributes: ['id', 'name', 'description']
          }
        ],
        attributes: { exclude: ['password'] }
      });

      res.json({
        success: true,
        message: 'User updated successfully',
        data: updatedUser
      });
    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   DELETE /api/users/:id
// @desc    Delete a user (soft delete)
// @access  Private (Admin, Staff)
router.delete('/:id', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  async (req, res) => {
    try {
      const { id } = req.params;
      const userId = parseInt(id);

      // Prevent self-deletion
      if (userId === req.user.id) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete your own account'
        });
      }

      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Check if user has critical role
      if (['Director'].includes(user.role?.name)) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete users with critical roles'
        });
      }

      // Soft delete
      user.isActive = false;
      await user.save();

      res.json({
        success: true,
        message: 'User deleted successfully'
      });
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   PUT /api/users/:id/password
// @desc    Change user password
// @access  Private (Admin, Staff, Self)
router.put('/:id/password', 
  authenticateToken, 
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
  ],
  async (req, res) => {
    try {
      const { id } = req.params;
      const userId = parseInt(id);
      const { currentPassword, newPassword } = req.body;

      // Check if user is changing their own password or has admin privileges
      if (userId !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to change this user\'s password'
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

      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Verify current password
      if (user.password) {
        const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
        if (!isPasswordValid) {
          return res.status(400).json({
            success: false,
            message: 'Current password is incorrect'
          });
        }
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 12);
      
      // Update password
      user.password = hashedPassword;
      user.passwordChangedAt = new Date();
      await user.save();

      res.json({
        success: true,
        message: 'Password changed successfully'
      });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   PUT /api/users/:id/status
// @desc    Toggle user active status
// @access  Private (Admin, Staff)
router.put('/:id/status', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  async (req, res) => {
    try {
      const { id } = req.params;
      const userId = parseInt(id);

      // Prevent self-deactivation
      if (userId === req.user.id) {
        return res.status(400).json({
          success: false,
          message: 'Cannot deactivate your own account'
        });
      }

      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Toggle status
      user.isActive = !user.isActive;
      await user.save();

      res.json({
        success: true,
        message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
        data: { isActive: user.isActive }
      });
    } catch (error) {
      console.error('Toggle user status error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/users/:id/activity
// @desc    Get user activity logs
// @access  Private (Admin, Staff, Self)
router.get('/:id/activity', 
  authenticateToken, 
  async (req, res) => {
    try {
      const { id } = req.params;
      const userId = parseInt(id);
      const { page = 1, limit = 20 } = req.query;

      // Check if user is accessing their own activity or has admin privileges
      if (userId !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to access this user\'s activity'
        });
      }

      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      const offset = (page - 1) * limit;

      // Get verification logs
      const verificationLogs = await VerificationLog.findAndCountAll({
        where: { verifiedBy: userId },
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      // Get notifications sent
      const notifications = await Notification.findAndCountAll({
        where: { senderId: userId },
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      const totalPages = Math.ceil(Math.max(verificationLogs.count, notifications.count) / limit);

      res.json({
        success: true,
        data: {
          verificationLogs: verificationLogs.rows,
          notifications: notifications.rows,
          pagination: {
            currentPage: parseInt(page),
            totalPages,
            itemsPerPage: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Get user activity error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/users/stats
// @desc    Get user statistics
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

      // Get user statistics
      const totalUsers = await User.count();
      const activeUsers = await User.count({ where: { isActive: true } });
      const newUsers = await User.count({
        where: {
          createdAt: {
            $gte: startDate,
            $lte: endDate
          }
        }
      });

      const roleStats = await User.findAll({
        include: [
          {
            model: Role,
            as: 'role',
            attributes: ['name']
          }
        ],
        attributes: [
          'roleId',
          [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
        ],
        group: ['roleId'],
        where: { isActive: true }
      });

      const lastLoginStats = await User.findAll({
        where: {
          lastLoginAt: {
            $gte: startDate,
            $lte: endDate
          }
        },
        attributes: [
          [Sequelize.fn('DATE', Sequelize.col('lastLoginAt')), 'date'],
          [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
        ],
        group: [Sequelize.fn('DATE', Sequelize.col('lastLoginAt'))],
        order: [[Sequelize.fn('DATE', Sequelize.col('lastLoginAt')), 'ASC']]
      });

      res.json({
        success: true,
        data: {
          period,
          startDate,
          endDate,
          totalUsers,
          activeUsers,
          newUsers,
          roleBreakdown: roleStats,
          loginActivity: lastLoginStats
        }
      });
    } catch (error) {
      console.error('Get user stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

module.exports = router;
